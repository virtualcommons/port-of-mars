# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Research participants and independent players have equal priority. Participants follow a study's instructions and play the assigned game. Independent players learn the rules and play solo or with others outside a study. Researchers and facilitators set up studies and use game records to analyze player behavior.

## Product Purpose

Port of Mars is an Arizona State University research project sponsored by the Interplanetary Initiative. The web game adapts a physical five-player card game into a research testbed for collective action. Players take responsibility for an early Martian settlement and face decisions about shared resources and individual goals under uncertainty. The game gives players a way to experience those tradeoffs and gives researchers a way to study how groups navigate them.

## Operating Context

The web app supports independent solo and multiplayer play, as well as study flows. Players can learn through the tutorial and manual. Multiplayer players join through a lobby. Study flows include study-specific instructions, with consent available in the application. Researchers and facilitators have administrative views for studies, rooms, and reports.

## Capabilities and Constraints

The game records player actions for research analysis. The privacy policy describes how participant data may be anonymized for publication and links to the study consent form. Keep study instructions and consent clear at the points where participants encounter them.

## Evidence on Hand

- `README.md` and `client/src/views/Home.vue` describe the project, its card-game origins, and its research purpose.
- `client/src/views/Tutorial.vue` and `client/src/views/Manual.vue` explain the game to players.
- `client/src/views/Privacy.vue` describes how participant information is handled.

## Product Principles

- Give independent play and research participation equal weight when making product decisions.
- Make the rules and consequences understandable before asking players to make consequential decisions.
- Preserve the tension between individual goals and the welfare of the settlement.
- Preserve the ability to study player behavior and communicate clearly how participant data is used.
