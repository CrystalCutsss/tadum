# docs/product — снимок документов Drive

> **Снимок, не редактировать.** Файлы этой папки — дословная копия документов из Google Drive `Tadum/`. Источник правды — Drive; обновление только скиллом `/sync-product-docs` (появится в блоке 8a). Снимок делается в блоке 1b. ID из таблиц могут устареть: в блоке 1b они сверяются поиском по имени внутри папки.

## Документы

| Документ | Drive ID | Что брать |
| :---- | :---- | :---- |
| План проекта Tadum.md | ищется по имени в папке `00` | §3 целиком — обоснования решений этого промпта |
| Журнал решений.md | `1XnSCpNYjNlMLP75RCW7jirXntyfV7wF3` | D-001…D-112 — при любом сомнении искать здесь |
| 00-roadmap.md | ищется по имени в папке `00` | состав v1 и критерии готовности |
| 01-roles.md | `1JrpXr6UVuqPt7t85lXSeiOnID03GA_4T` | `resolveRoles`, матрицы прав, «что не показываем» |
| 01-cabinet-structure.md | `1UtfHI7HdHnS38-972vicAuvJWdU785O8` | маршруты и `screen_id`, оболочка (§2 — сайдбар `sidebar-08`, решение Кирилла 2026-11-06), шкала, карточка шага |
| 01-entities.md | `1F2l3jNAUlHjM6JZJgfRqXRjdIWdR58ER` | YAML сущностей → типы и Zod; персоны |
| 01-statuses.md | `1XEeojLX04fOTNt7d4gPGrsMgwz0cvasi` | маппинг стадий, машины состояний, мок-действия §10 |
| 01-nfr-locale-brand.md | `1qQQtS8FhI_mtOA0P1BkI2NHWSCXZmKX5` | локаль, форматтеры, NFR, токены, TOV |
| tov-lexicon.json | `1W2G4zoLEu8kqJkmeGs3gZoK98GNXo1r7` | копируется в репозиторий побайтно |
| 04-metrics-and-events.md | `1GbdRrWcAa_vqZi20FHLMACGHKIDtATKF` | словарь событий → `events.ts` |
| Сценарии SC-01…SC-10, SP-01…SP-05 | папка `1aZic7MiF3mXDjwlP8ii4bBpD-D5aSRcX` | для v1: SC-01, SC-05, SC-10, SP-01 (часть) |
| Шаблон брифа фичи (Claude Code).md | `1evxCl6LwyKliUFmp_4GRwG4FUj9ioLLp` | → `docs/templates/feature-brief.md` |
| Definition of Done для PR.md | `1Khr1JkbcTTGnmzJw9fGlQmx3r-noZi8X` | → `.github/PULL_REQUEST_TEMPLATE.md` |
| Требования к кабинету — клиент / поставщик | `1RhWLbD8PIPTYq5HcjOaSifV9JgLN2128` / `1m7p6aNOBqaZYZ7DDkHhjc6hMRziYxJAi` | исходные требования, только для контекста |

## Папки Drive

| Папка Drive | ID | Что туда кладёт агент |
| :---- | :---- | :---- |
| `Tadum/` (корень) | `12ocVUApnD-KvXbsLA-f9-PWJ7EKC-1-E` | — |
| `00 Управление проектом` | `1K8PD3IAS4w6yGxGIzWPKXRWNIyI2lQ9V` | — |
| `01 Требования к продукту` | `1tN-xzFloaCDJ673K0l5DAKID5h_EgG3d` | — |
| `02 Дизайн-система и бренд` | `1i2RYOPmbJdlBjhoGxBFA0YH35D9xVzfL` | `02-design-system.md` — пресет и токены Tadum (блок 4a) |
| `04 Аналитика и метрики` | `1nM7hJ8imM9AU9RnSza1nsmNF9ClICs-y` | — |
| `05 Разработка` | `19icVaCN1pyAZs5MeDuNv9N8ahrzgOu6w` | `05-claude-code-environment.md`, `05-backend-contract.md`, `05-migration-to-gitlab.md` (блоки 7b, 8b) |
| `05 Разработка/Фичи` | `1avpWsSHxsypPO5w0qL0gyue7P5ZNGtZr` | брифы `TD-###` (скилл `/feature-brief`) |
| `05 Разработка/ADR` | `1V4wbfmUgvKfdf9K4gDU1Bbk8BFeYX-Yw` | ADR-001…003 уже лежат; новые ADR |
| `06 Версии прототипа` | `1jaJlwTatckcrnzIE-qZBLDSDhWDejDFT` | `v1.md` (блок 9\) |

## Файлы снимка

Размер — тела файла без строки-шапки; совпадает с `fileSize` в Drive. Путь с `/` в начале — от корня репозитория (копии вне `docs/product/`).

| Файл | Drive ID | Байт | Дата синхронизации |
| :--- | :--- | ---: | :--- |
| `00-decision-log.md` | `1XnSCpNYjNlMLP75RCW7jirXntyfV7wF3` | 92236 | 2026-12-16 |
| `00-project-plan.md` | `1bKuGU_8yPYRjrjtCg6dveYTCz6b0jAbt` | 80539 | 2026-11-05 |
| `00-roadmap.md` | `1G6lT0bt9sdm8n_VM4nnWAkrfETiUvdRh` | 15602 | 2026-11-15 |
| `01-cabinet-structure.md` | `1UtfHI7HdHnS38-972vicAuvJWdU785O8` | 29027 | 2026-12-16 |
| `01-entities.md` | `12OpdYn6B81vhbscXwxWzcl5AGHm9Cn9f` | 28010 | 2026-11-30 |
| `01-nfr-locale-brand.md` | `1qQQtS8FhI_mtOA0P1BkI2NHWSCXZmKX5` | 50148 | 2026-12-16 |
| `01-roles.md` | `1lC5-bx9fNZON8t35VC119J-vmg8EwouD` | 18880 | 2026-11-27 |
| `01-statuses.md` | `1CvqwKNA9Mgl-vbQT_X3Cb4z3vA-ygRhG` | 24754 | 2026-11-25 |
| `04-metrics-and-events.md` | `1GTpzk-Wsc5OmfiK9U1pvPO6_2BMZu_r0` | 30732 | 2026-12-03 |
| `requirements-client.md` | `1RhWLbD8PIPTYq5HcjOaSifV9JgLN2128` | 21795 | 2026-11-05 |
| `requirements-supplier.md` | `1OlsWI4k2pjxvu-2fqDsNNrsG_XuU6ykr` | 13895 | 2026-11-24 |
| `scenarios/SC-01-first-login.md` | `1afkiCjuGVV8jju2PukPkQ5Gh7b3OTU4l` | 23830 | 2026-11-27 |
| `scenarios/SC-02-document-collection.md` | `1wXKgO29p_JrocTKw5Q2240s-KKr7b1G2` | 22238 | 2026-11-27 |
| `scenarios/SC-03-document-rejected.md` | `1fZ6uUpH3UTQ67Trvm4IexKFeVi00hJm7` | 15106 | 2026-11-27 |
| `scenarios/SC-04-more-docs-requested.md` | `1MPGX6sZMM4DKAZTWSoJIHx4LBUXWwB1p` | 13970 | 2026-11-27 |
| `scenarios/SC-05-under-review.md` | `1fBuhPbsSemDhooBvoSZ8j8XRs2IPERaI` | 14133 | 2026-11-27 |
| `scenarios/SC-06-approval-and-limit-setup.md` | `1rdRLqJ8m3SLOyvYgf-dq4X57yTtKWmRp` | 24608 | 2026-11-19 |
| `scenarios/SC-07-limit-active.md` | `1Jz-kl4qVaivP2d7VvxJQ9Xd2dwyMWlxa` | 28802 | 2026-12-16 |
| `scenarios/SC-08-application-closed.md` | `1BNvSUhGlbB67aL6lC9w-MqudC5Ab37nh` | 13949 | 2026-11-27 |
| `scenarios/SC-09-returning-client.md` | `11F1uBqDQqfEziklBs_IbYt8hrg0WJjoV` | 11143 | 2026-11-27 |
| `scenarios/SC-10-service-scenarios.md` | `12VeurQ1BMCUIRwN7Kq5Lmz8e3vtUgZaa` | 18491 | 2026-11-11 |
| `scenarios/SP-01-supplier-login-and-home.md` | `1HxoCEOqyTRXm4I-e61QpuAKeVCody01J` | 18348 | 2026-11-27 |
| `scenarios/SP-02-referral-link-and-qr.md` | `1qt2GPj5FPuV7tdmzESWRsu3ZrhRcW1BS` | 16300 | 2026-11-24 |
| `scenarios/SP-03-supplier-documents.md` | `1xS0gpWP0-JPbwlB-e8tWjkJt0ckDZnho` | 20373 | 2026-11-25 |
| `scenarios/SP-04-referred-clients.md` | `1gw1pSx0fkEx3xkpmg5zMcm1dY9qM2Xat` | 16893 | 2026-11-05 |
| `scenarios/SP-05-offer-and-materials.md` | `1M8We-maaBRoZ_wd4iZSp41rdZvYeYMBH` | 15671 | 2026-11-05 |
| `tov-lexicon.json` | `1W2G4zoLEu8kqJkmeGs3gZoK98GNXo1r7` | 27127 | 2026-11-05 |
| `/tov-lexicon.json` | `1W2G4zoLEu8kqJkmeGs3gZoK98GNXo1r7` | 27127 | 2026-11-05 |
| `/docs/templates/feature-brief.md` | `1evxCl6LwyKliUFmp_4GRwG4FUj9ioLLp` | 7666 | 2026-11-05 |
| `/docs/dod.md` | `1Khr1JkbcTTGnmzJw9fGlQmx3r-noZi8X` | 11260 | 2026-11-05 |
| `/.github/PULL_REQUEST_TEMPLATE.md` | `1Khr1JkbcTTGnmzJw9fGlQmx3r-noZi8X` | 11260 | 2026-11-05 |

Папки, которых нет в таблице §0.2: `05 Разработка/Шаблоны` — `1Ab_l7PP0wqYv5GLmeGDsBbwajfFRbksO` (шаблон брифа и DoD), `Business requirements` — `15dryG1NbeZbbSvOmln_dznyRSL0aBufH` (требования к кабинетам).
