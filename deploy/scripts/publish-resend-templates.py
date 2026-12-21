#!/usr/bin/env python3
"""Publish the checked-in Port of Mars staging templates to Resend."""

import argparse
import json
import os
import re
import sys
import warnings
from contextlib import closing
from getpass import GetPassWarning, getpass
from http.client import HTTPException, HTTPSConnection
from pathlib import Path
from urllib.parse import quote

TEMPLATE_DIR = Path(__file__).resolve().parents[1] / "templates" / "resend"
TEMPLATES = (
    (
        "verification",
        "[Port of Mars] Verify your email",
        ("RECIPIENT_EMAIL", "VERIFICATION_URL"),
        "RESEND_VERIFICATION_TEMPLATE_ID",
    ),
    (
        "tournament-reminder",
        "[Port of Mars] Upcoming tournament launch",
        ("USERNAME", "LAUNCH_TIME", "TOURNAMENT_URL"),
        "RESEND_TOURNAMENT_REMINDER_TEMPLATE_ID",
    ),
)


def api_request(api_key, method, path, payload=None):
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "User-Agent": "port-of-mars-template-publisher/1.0",
    }
    body = json.dumps(payload).encode("utf-8") if payload is not None else None
    with closing(HTTPSConnection("api.resend.com", timeout=20)) as connection:
        connection.request(method, path, body=body, headers=headers)
        response = connection.getresponse()
        if method == "GET" and response.status == 404:
            return None
        if not 200 <= response.status < 300:
            error = f"Resend {method} {path} failed (HTTP {response.status})."
            if response.status in (401, 403):
                error += " Check the full-access key and its workspace permissions."
            raise RuntimeError(error)
        return json.load(response)


def load_template(slug, subject, variables):
    html = (TEMPLATE_DIR / f"{slug}.html").read_text(encoding="utf-8").strip()
    placeholders = set(re.findall(r"\{\{\{\s*([A-Za-z0-9_]+)\s*\}\}\}", html))
    if placeholders != set(variables):
        raise RuntimeError(f"{slug}.html must use these variables: {', '.join(variables)}.")
    return {
        "name": f"Port of Mars staging {slug.replace('-', ' ')}",
        "alias": f"pom-staging-{slug}",
        "subject": subject,
        "html": html,
        "variables": [{"key": variable, "type": "string"} for variable in variables],
    }


def publish_template(api_key, template, update):
    alias = template["alias"]
    remote = api_request(api_key, "GET", f"/templates/{alias}")
    if remote is None:
        created = api_request(api_key, "POST", "/templates", template)
        template_id = created["id"]
    else:
        template_id = remote["id"]
        expected_vars = {(variable["key"], variable["type"]) for variable in template["variables"]}
        remote_vars = {
            (variable["key"], variable["type"]) for variable in (remote.get("variables") or [])
        }
        if remote_vars != expected_vars:
            raise RuntimeError(f"{alias} has different Resend variable definitions.")

        published = remote["status"] == "published"
        same_copy = (
            remote["subject"] == template["subject"]
            and (remote["html"] or "").strip() == template["html"]
        )
        if update:
            if published and same_copy and not remote.get("has_unpublished_versions"):
                return template_id
            api_request(
                api_key,
                "PATCH",
                f"/templates/{quote(template_id, safe='')}",
                {"subject": template["subject"], "html": template["html"]},
            )
        elif published:
            return template_id
        elif not same_copy:
            raise RuntimeError(
                f"{alias} has a different draft. Review it in Resend or rerun with --update."
            )

    api_request(api_key, "POST", f"/templates/{quote(template_id, safe='')}/publish")
    return template_id


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--update", action="store_true", help="publish the checked-in copy to existing staging templates"
    )
    args = parser.parse_args()

    templates = [
        (load_template(slug, subject, variables), setting)
        for slug, subject, variables, setting in TEMPLATES
    ]
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    if not api_key:
        with warnings.catch_warnings():
            warnings.simplefilter("error", GetPassWarning)
            api_key = getpass("Resend full-access API key: ").strip()
    if not api_key:
        raise RuntimeError("A Resend full-access API key is required.")
    if any(not 33 <= ord(character) <= 126 for character in api_key):
        raise RuntimeError("The Resend API key must be a single token without whitespace.")

    settings = {}
    for template, setting in templates:
        settings[setting] = publish_template(api_key, template, args.update)
        print(f"Ready: {template['alias']}", file=sys.stderr)

    print("EMAIL_PROVIDER=resend")
    for setting, template_id in settings.items():
        print(f"{setting}={template_id}")


if __name__ == "__main__":
    try:
        main()
    except (EOFError, GetPassWarning):
        sys.exit("Run from an interactive terminal or provide RESEND_API_KEY through the environment.")
    except KeyboardInterrupt:
        sys.exit("Template publishing interrupted.")
    except (HTTPException, OSError, RuntimeError, ValueError, KeyError) as error:
        sys.exit(str(error))
