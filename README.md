<p align="center">
  <img src="https://raw.githubusercontent.com/meilisearch/integration-guides/main/assets/logos/logo.svg" alt="Instant-Meilisearch" width="200" height="200" />
</p>

<h1 align="center">Meilisearch Javascript plugins</h1>

<h4 align="center">
  <a href="https://github.com/meilisearch/meilisearch">Meilisearch</a> |
  <a href="https://www.meilisearch.com/cloud?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=nav">Meilisearch Cloud</a> |
  <a href="https://www.meilisearch.com/docs?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=nav">Documentation</a> |
  <a href="https://discord.meilisearch.com">Discord</a> |
  <a href="https://www.meilisearch.com/roadmap">Roadmap</a> |
  <a href="https://www.meilisearch.com/?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=nav">Website</a> |
  <a href="https://www.meilisearch.com/docs/faq?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=nav">FAQ</a>
</h4>

<p align="center">
  <a href="https://github.com/meilisearch/meilisearch-js-plugins/actions"><img src="https://github.com/meilisearch/meilisearch-js-plugins/workflows/Tests/badge.svg?branch=main" alt="Tests"></a>
  <a href="https://github.com/meilisearch/meilisearch-js-plugins/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-informational" alt="License"></a>
</p>

[Meilisearch](https://www.meilisearch.com?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=intro) is a search engine for fast, relevant full-text, semantic, and hybrid search. The easiest way to get started and run it in production is [Meilisearch Cloud](https://cloud.meilisearch.com/register?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=intro): create a project and get your API credentials in minutes, with no servers to deploy, upgrade, or maintain. The engine is open source under the MIT license, so you can also self-host it.

This repository contains clients and plugins to use Meilisearch with third party tools.

## Table of Contents <!-- omit in TOC -->

- [☁️ Ways to run Meilisearch](#️-ways-to-run-meilisearch)
- [📖 Documentation](#-documentation)
- [🐱 Plugins](#-plugins)
- [⚙️ Development Workflow and Contributing](#️-development-workflow-and-contributing)

## ☁️ Ways to run Meilisearch

| | What you get | Get started |
| --- | --- | --- |
| **Meilisearch Cloud** (recommended) | Managed Meilisearch: no servers to deploy or upgrade, plus monitoring, search analytics, and team management. 14-day trial. | [Create a project](https://cloud.meilisearch.com/register?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=ways-to-run) |
| **Self-hosted (MIT / Enterprise)** | Run the open-source engine on your own infrastructure, or scale with Enterprise Edition. | [Install locally](https://www.meilisearch.com/docs/resources/self_hosting/getting_started/install_locally?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=ways-to-run) |

All plugins in this repository work identically with Meilisearch Cloud and self-hosted instances. See [migrating to Meilisearch Cloud](https://www.meilisearch.com/docs/resources/migration/migrating_cloud?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=ways-to-run).

## 📖 Documentation

- [Meilisearch documentation](https://www.meilisearch.com/docs/?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=docs) — API reference, guides, and [Cloud quick start](https://www.meilisearch.com/docs/getting_started/first_project?utm_campaign=oss&utm_source=github&utm_medium=meilisearch-js-plugins&utm_content=docs).
- [llms.txt](https://www.meilisearch.com/docs/llms.txt) — machine-readable docs index for LLMs and coding agents.

## 🐱 Plugins

### Plugins in this repository
|                                                    |                                                                                           |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [`instant-meilisearch`](./packages/instant-meilisearch)  | The search client for [instantsearch.js](https://github.com/algolia/instantsearch).                                         |
| [`autocomplete-client`](./packages/autocomplete-client)  | The search client for [autocomplete](https://github.com/algolia/autocomplete).                                         |
|                              |                                         |

### Other Plugins

|                                                    |                                                                                           |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [`strapi-plugin-meilisearch`](https://github.com/meilisearch/strapi-plugin-meilisearch)  | The plugin to add and synchronize your [Strapi](https://strapi.io/) collections on Meilisearch.                                         |
| [`firestore-meilisearch`](https://github.com/meilisearch/firestore-meilisearch/)  | The plugin to synchronize your [firestore](https://firebase.google.com/docs/firestore) data on Meilisearch.                                         |
| [`gatsby-plugin-meilisearch`](https://github.com/meilisearch/gatsby-plugin-meilisearch/)  | The plugin to index your [Gatsby](https://www.gatsbyjs.com/) content to Meilisearch.                                         |
| [`docs-searchbar.js`](https://github.com/meilisearch/docs-searchbar.js)  | A search bar integration for all kinds of documentation.                                         |
| [`vuepress-plugin-meilisearch`](https://github.com/meilisearch/vuepress-plugin-meilisearch)  | The plugin to use docs-searchbar.js with `vuepress`.                                         |
|                              |                                         |

## ⚙️ Development Workflow and Contributing

Any new contribution is more than welcome in this project!

If you want to know more about the development workflow or want to contribute to the plugins in this repository, please visit our [contributing guidelines](/CONTRIBUTING.md) for detailed instructions!

<hr>

**Meilisearch** provides and maintains many **SDKs and Integration tools** like this one. We want to provide everyone with an **amazing search experience for any kind of project**. If you want to contribute, make suggestions, or just know what's going on right now, visit us in the [integration-guides](https://github.com/meilisearch/integration-guides) repository.
