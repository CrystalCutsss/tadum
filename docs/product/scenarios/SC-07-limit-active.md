<!-- source: Drive 13zooxGOoyyi1A0_XJzb-T2iclVEByD6f, synced: 2026-12-03. Не редактировать — источник в Drive. -->
# SC-07 · Лимит одобрен

| Поле | Значение |
|---|---|
| **ID** | `SC-07` |
| **Роли** | `client_contact`, `client_owner` |
| **Экраны** | `client.home` (блоки `#limit`, `#how-to-buy`), `client.documents` (карточка «Лимит одобрен», подробности заявки в выдвижной панели — D-082), `client.help` |
| **Предусловие** | Чек-лист завершён (SC-06); `client_status = approved` с лимитом `active`, либо `client_status = first_purchase` |
| **Статусы** | Odoo: Client Approved → Payment done; лимит `active` |
| **Цель** | Клиент видит, сколько у него есть и сколько доступно, и понимает, как оформить покупку у поставщика через Tadum |
| **Метрика** | Доля клиентов с активным лимитом, совершивших первую покупку за 30 дней (Client Approved → Payment done); доля открытий «Как оформить покупку» и переходов в WhatsApp из него |
| **Версия прототипа** | v4 |
| **Персоны мока** | `client_active` (150 000 SAR, сделок и графика платежей нет — использовано 0, D-110), `client_first_purchase` (одна сделка `payment_done`, график: оплачен, срок прошёл, два впереди), `client_repaying` (две сделки, клиент платит по графику, D-104), вариант `used = 0` |
| **Связанные документы** | `01-cabinet-structure.md` §1 (D-023), §5–6; `01-entities.md` §2.7, §2.9; `01-statuses.md` §6, §8 |
| **Статус** | черновик — живой каркас (вопросы закрыты) |

---

## 1. Основной сценарий

На экране «Заявка» при лимите `active` — карточка «Your limit»: сумма, «Limit approved» с датой, «Sent for review» с датой, «Open application» → выдвижная панель с подробностями заявки (D-082). Главная (`/c/home`) доступна только при активном лимите (D-098); её состав — D-099…D-101, бриф TD-002.

```
Дано:  лимит active: approved 150 000, used 42 500, available 107 500 (SAR); client_status = approved
Когда: клиент входит в кабинет или открывает /c/home
Тогда: в меню первым пунктом «Home» (D-098); шкалы и карточки следующего шага на home нет (они в «Заявке»);
       блок #limit: доступная сумма крупно, горизонтальная полоса доли использованного (D-037), подписи
       «одобрено» и «использовано N%» (D-107); суммы через formatMoney;
       под суммой одна главная кнопка «Новая покупка» (D-099);
       блок #how-to-buy: три шага текстом, без собственной кнопки, сворачивается ссылкой «Скрыть»;
       менеджер и ссылка «Договор и документы» → /c/documents;
       событие screen_viewed {status: approved, limit_status: active, used_share_bucket}

Дано:  клиент впервые открывает home после активации лимита
Тогда: над блоком #limit карточка «Что теперь можно» (три строки) с кнопкой «Понятно» (D-101);
       событие home_welcome_viewed
Когда: клиент нажимает «Понятно»
Тогда: карточка исчезает и больше не показывается; событие home_welcome_dismissed

Когда: клиент нажимает «Новая покупка»
Тогда: открывается форма из двух полей — «Сумма» и «Поставщик» (D-100); над суммой подсказка о доступной сумме;
       кнопка «Отправить в WhatsApp» всегда активна: поля проверяются по нажатию, дальше ошибки обновляются
       по мере ввода; пустые поля и сумма больше доступной не дают отправить (D-110);
       событие purchase_request_opened
Когда: клиент заполняет поля и нажимает «Отправить в WhatsApp»
Тогда: открывается wa.me/966579768881 с текстом support.prefill.purchase_request {company, supplier, amount};
       на бэкенд форма ничего не отправляет; событие purchase_request_whatsapp_opened

Дано:  первая сделка дошла до оплаты (мок: createDeal(25000, supplier) → payDeal); odoo_stage = Payment done;
       client_status = first_purchase; used пересчитан
Когда: клиент открывает /c/home
Тогда: home тот же: блок #limit обновлён, блок #how-to-buy остаётся (следующие покупки — так же);
       баннера о смене статуса на главной нет, при открытом экране — тост (D-034, D-106);
       событие screen_viewed {status: first_purchase}
```

```
Дано:  у клиента есть взносы по сделкам, оплаченным поставщику (D-102)
Когда: клиент открывает /c/home
Тогда: под карточкой лимита — блок «Платежи» (D-108): до трёх карточек взносов равной ширины — статус одним словом
       и дата, иконка статуса, сумма; не помещаются — ряд листается вбок. Первая выделена тёмной карточкой с лучами:
       взнос со сроком в прошлом (статус «Overdue», тёплые лучи) или, если его нет, ближайший; у обоих — кнопка
       «Как оплатить» без иконки (D-109);
       кнопки «История платежей» на главной нет;
       событие repayments_viewed {upcoming_count_bucket, has_overdue}
Когда: клиент нажимает на взнос
Тогда: детали взноса в модальном окне (на телефоне — шторка по высоте содержимого, D-109): сумма, срок, дата,
       поставщик; кнопка «Как оплатить» — точка входа (D-104):
       открывает WhatsApp Tadum с готовым текстом и номером платежа; способ оплаты на экране не объясняется;
       события repayment_details_opened {status, source}, repayment_pay_clicked {status}
```

Раздел сделок, история покупок и платежей на главной (D-108) и загрузка квотации — вне MVP (фаза 2); способ оплаты взноса не прорабатывается (D-104).

---

### Раскладка главной (D-105, 2026-11-29)

```
Дано:  у компании два лимита по двум заявкам (client_repaying)
Когда: клиент открывает /c/home
Тогда: сверху — карточка лимита со статичным градиентным фоном (D-107, D-108): доступная сумма по центру, полоса, «одобрено» и
       «использовано N%», белая кнопка «Новая покупка» (есть взнос со сроком в прошлом — кнопки нет, D-110); показан лимит текущей (последней) заявки, слайдера пока нет (D-107);
       ниже — «Платежи» (общие для всех лимитов) и «Как оформить покупку» (D-108): с 1280 px в две колонки одной
       высоты, уже — друг под другом;
       карточки первого визита и ссылки «Договор и документы» нет
(листание лимитов — вне текущей версии, D-107)
Дано:  любой клиент с активным лимитом
Тогда: в блоке «Как оформить покупку» — три шага с номерами в одном белом блоке, без кнопки (D-108):
       получить квотацию у поставщика; отправить её в WhatsApp — мы покупаем товар у поставщика; платить на согласованных условиях (home.how_to_buy.*, D-110)
```

## 2. Альтернативные сценарии и ошибки

| # | Условие | Что видит (ключ) | Действие | Событие |
|---|---|---|---|---|
| A1 | `used = 0` | Вместо пустого графика — текст `limit.not_used_yet`; доступный = одобренный | — | — |
| A2 | `available = 0` (лимит выбран полностью) | Визуализация 100 %, текст `limit.fully_used`; «Как оформить покупку» остаётся, с подписью `limit.fully_used_hint`; вместо «Новая покупка» — «Написать менеджеру» (`support.prefill.limit_full`) | поддержка | `limit_fully_used_viewed` |
| A3 | `used > approved` (ошибка данных) | `available` показываем как 0, визуализация 100 %; событие несогласованности; UI не падает | — | `data_inconsistency {kind: used_exceeds_approved}` |
| A4 | Лимит `cancelled` после активации | Главная остаётся доступной (D-099): под блоком `#limit` нейтральная плашка `limit.cancelled` и «Связаться с нами» (D-086); `#how-to-buy` и кнопка покупки скрыты | поддержка | `limit_cancelled_viewed` |
| A5 | Клиент открывает `/c/documents` | Режим чтения, баннер `documents.approved_banner` | — | — |
| A6 | Офлайн | Последние известные суммы из кэша с подписью `common.cached_at {time}`; кнопка WhatsApp работает (внешняя) | — | — |
| A7 | Очень большие суммы (≥ 10 000 000) | Форматирование с разделителями групп, без сокращений «M»; макет не ломается на 360 px | — | — |
| A8 | Английский интерфейс | Валюта «SAR 107,500»; арабский — «107,500 ر.س» (D-006), цифры западные | — | — |
| A10 | Форма покупки: сумма пустая; ноль или не число; больше доступной; поставщик пустой; поставщик из 1 знака | Ошибка под полем (`home.purchase.amount_error`, `home.purchase.amount_invalid`, `home.purchase.amount_over {amount}`, `home.purchase.supplier_error`, `home.purchase.supplier_short`) — после нажатия «Отправить в WhatsApp», кнопка всегда активна; сообщение не отправляется (D-100, D-110) | исправить | — |
| A12 | Взносов нет (покупка ещё не оплачена поставщику) | В блоке «Платежи» одна строка `home.payments.empty` | — | — |
| A13 | У взноса прошёл срок | Взнос первым в блоке, тёмная карточка с тёплыми лучами, статус «Overdue» / «متأخرة» (`home.payments.status.overdue`, D-108), кнопка «Как оплатить»; в деталях — крупная метка «Срок платежа прошёл» под суммой и «N дней назад», без подсказки и «Написать нам» (D-109); кнопки «Новая покупка» в карточке лимита нет, карточка ниже (D-110) | WhatsApp | `repayment_pay_clicked {status: overdue}` |
| A11 | Клиент без активного лимита открывает `/c/home` | Редирект на `/c/documents`; пункта «Home» в меню нет (D-098) | — | — |
| A9 | `dual`: клиент — ещё и поставщик | В `#how-to-buy` без изменений; переключение в кабинет поставщика — через шапку | — | — |

---

## 3. Состояния экранов

| Экран / блок | Состояние | Что показываем |
|---|---|---|
| `#limit` | active | Три суммы, визуализация доли (D-107) |
| `#limit` | active-not-used (A1) | Суммы, текст вместо графика |
| `#limit` | active-fully-used (A2) | 100 %, подсказка |
| `#limit` | loading | Скелетон трёх сумм |
| `#limit` | cancelled (A4) | Нейтральный текст |
| `#how-to-buy` | normal | Три шага, без собственной кнопки (D-100), ссылка «Скрыть»; подпись про сроки отсутствует |
| `#how-to-buy` | collapsed | Только заголовок и ссылка «Показать»; состояние запоминается |
| форма покупки | normal / ошибки | Два поля, подсказка о доступной сумме, три ошибки (A10) |
| карточка первого визита | shown / dismissed | Три строки и «Понятно» (D-101) |
| `#how-to-buy` | fully-used | То же + подпись |
| `client.home` | first-purchase | Тот же экран, суммы обновлены; баннера смены статуса нет (D-106) |
| `#repayments` | empty (A12) | Заголовок и одна строка |
| `#repayments` | upcoming | Ближайший взнос — тёмная карточка с синими лучами и «Как оплатить», ещё до двух белых карточек (D-108) |
| `#repayments` | overdue (A13) | Взнос со сроком в прошлом первым, тёплые лучи, «Overdue» и «Как оплатить»; в карточке лимита нет «Новой покупки» (D-110) |
| детали взноса | details | Детали взноса с «Как оплатить» (D-104); панели истории на главной нет (D-108) |
| все | длинный арабский текст | Шаги инструкции до 3 строк каждый |
| все | RTL / LTR, light / dark | Полоса прогресса зеркалится по направлению заполнения; подписи сумм выровнены по началу строки; цвета визуализации — из токенов, контраст проверен в тёмной теме |

---

## 4. Тексты интерфейса (AR / EN) — предложение

| Ключ | EN | AR | Примечание |
|---|---|---|---|
| `limit.active_title` | Your trade limit is active | حدّك التجاري نشط | |
| `limit.approved` | Approved | المعتمد | подпись суммы |
| `limit.used` | Used | المستخدم | |
| `limit.available` | Available | المتاح | |
| `limit.used_share` | {percent}% used | تم استخدام {percent}% | подпись визуализации |
| `limit.not_used_yet` | You haven't used your limit yet. Your full amount is available | لم تستخدم حدّك بعد. المبلغ كامل متاح لك | A1 |
| `limit.fully_used` | Your limit is fully used | تم استخدام حدّك بالكامل | A2 |
| `limit.fully_used_hint` | As payments are made, the available amount will grow again | مع سداد الدفعات سيزداد المبلغ المتاح مجددًا | A2; без сроков |
| `limit.updated_at` | Updated {time} | آخر تحديث {time} | относительное время |
| `next_step.how_to_buy` | Ready to buy? Here's how it works with your supplier | جاهز للشراء؟ إليك كيف يتم ذلك مع مورّدك | owner = user |
| `next_step.first_purchase_done` | Your first purchase is complete. You can keep buying the same way | اكتملت عمليتك الأولى. يمكنك مواصلة الشراء بالطريقة نفسها | owner = none |
| `how_to_buy.title` | How to make a purchase | كيف تتم عملية الشراء | |
| `how_to_buy.step1` | Agree on the goods and price with your supplier | اتفق مع مورّدك على البضاعة والسعر | |
| `how_to_buy.step2` | Ask the supplier for a quotation in your company's name | اطلب من المورّد عرض سعر باسم شركتك | |
| `how_to_buy.step3` | Tap New purchase and send the details on WhatsApp. Tadum buys the goods from your supplier, and you pay in parts | اضغط على «عملية شراء جديدة» وأرسل التفاصيل عبر واتساب. تشتري تدوم البضاعة من مورّدك وتسدد أنت على دفعات | решение Кирилла 2026-11-27 (D-100: покупка начинается с формы); разрешённые формулировки: «Tadum покупает товар у вашего поставщика», «платите частями» |
| `how_to_buy.whatsapp` | Send a quotation on WhatsApp | إرسال عرض السعر عبر واتساب | |
| `support.prefill.quotation` | Hello, I'd like to make a purchase through Tadum for {company}. Here is the quotation: | مرحبًا، أرغب في إجراء عملية شراء عبر تدوم لشركة {company}. إليكم عرض السعر: | |
| `common.cached_at` | Shown as of {time} | البيانات كما في {time} | A6 |
| `home.purchase.cta` | New purchase | — | главная кнопка под суммой (D-099); AR — в брифе TD-002 |
| `home.purchase.amount` / `.supplier` / `.submit` | Amount / Supplier / Send on WhatsApp | — | форма (D-100) |
| `home.purchase.amount_hint` | You have {amount} available | — | над полем суммы |
| `home.purchase.amount_error` | Enter the purchase amount | — | A10; поле пустое |
| `home.purchase.amount_invalid` | Enter an amount greater than 0 | — | A10; ноль или не число |
| `home.purchase.amount_over` | This is more than your available amount. Enter up to {amount} | — | A10; по нажатию, сообщение не отправляется |
| `home.purchase.supplier_error` | Enter the supplier's name | — | A10; поле пустое |
| `home.purchase.supplier_short` | Enter at least 2 characters | — | A10; 1 знак |
| `support.prefill.purchase_request` | Hello, I'd like to make a purchase through Tadum for {company}. Supplier: {supplier}. Amount: {amount}. | — | D-100 |
| `support.prefill.limit_full` | Hello, the trade limit for {company} is fully used. I'd like to discuss my next purchase. | — | A2 |
| `home.welcome.title` / `.item1…3` / `.dismiss` | Your trade limit is active / … / Got it | — | D-101; тексты строк — в брифе TD-002 |
| `how_to_buy.hide` / `how_to_buy.show` | Hide / How to make a purchase | — | |
| `limit.cancelled` | Your trade limit is not active right now | — | A4; без причины |
| `home.docs_link` | Agreement and documents | — | → `/c/documents`; не используется с D-105 |
| `home.limit.application` | Application from {date} | — | подпись слайда лимита (D-105); не используется с D-107 |
| `home.limit.position` | Limit {position} of {count} | — | для скринридера, слайдер (D-105); не используется с D-107 |
| `home.purchases.title` / `home.payments.title` | Purchases / Payments | — | блоки главной (D-105); «Purchases» не используется с D-108 |
| `home.payments.status.upcoming` / `.overdue` | Upcoming / Overdue | قادمة / متأخرة | статус на карточке взноса (D-108); «Overdue» — решение Кирилла 2026-11-30 |
| `home.how_to_buy.title` / `.quote` / `.send` / `.pay` (`.title`, `.hint`) | How to make a purchase; шаги | — | блок инструкции (D-108) |
| `home.purchases.stage.*` | Quotation / Approved / Paid to supplier / Repaid / Cancelled | — | стадия сделки словами |
| `home.purchases.outstanding` | {amount} left to pay | — | у оплаченных поставщику |
| `home.manager.cta` | Message us | راسلنا | лимит выбран полностью (A2), взнос со сроком в прошлом (A13); решение Кирилла 2026-11-27 |
| `repayments.title` / `.history` / `.next` | Payment schedule / Payment history / Next payment | — | D-102 |
| `repayments.overdue` / `.groups.overdue` | Payment date has passed / Past payment date | — | A13; без «просрочка» |
| `repayments.due_today` / `.due_in_days` / `.overdue_days` | Due today / Tomorrow, In {count} days / {count} days ago | — | дни — календарные по Asia/Riyadh |
| `repayments.empty` | Your payment schedule will appear once we pay your supplier for your purchase | — | A12 |
| `repayments.how_to_pay.cta` | How to pay | — | точка входа (D-104) |
| `support.prefill.repayment` | Hello, I have a question about payment {reference} for {company}. | — | A13 |
| `support.prefill.repayment_pay` | Hello, I'd like to make payment {reference} for {company}. | — | «Как оплатить» (D-104); решение Кирилла 2026-11-27 |

Проверка TOV: «торговый лимит», «купите сейчас — платите частями», «Tadum покупает товар у вашего поставщика» — из разрешённого списка; нет «кредит / процент / BNPL».

---

## 5. События аналитики

| Событие | Когда | Свойства |
|---|---|---|
| `screen_viewed` | `home` с активным лимитом | `{ screen_id, status, limit_status: 'active', used_share_bucket: '0' \| '1-25' \| '26-50' \| '51-75' \| '76-99' \| '100' }` |
| `how_to_buy_viewed` | блок попал в область видимости | `{}` |
| `how_to_buy_whatsapp_clicked` | нажата кнопка WhatsApp | `{ used_share_bucket }` |
| `purchase_request_opened` | открыта форма покупки | `{ used_share_bucket }` |
| `purchase_request_whatsapp_opened` | нажата отправка в форме | `{ amount_bucket, used_share_bucket }` |
| `home_welcome_viewed` / `home_welcome_dismissed` | показана / закрыта карточка первого визита | `{}` |
| `how_to_buy_toggled` | блок свёрнут или развёрнут | `{ open }` |
| `limit_fully_used_viewed` | показано состояние A2 | `{}` |
| `limit_cancelled_viewed` | показано A4 | `{}` |
| `data_inconsistency` | A3 | `{ kind }` |
| `home_limit_switched` | перелистнут лимит (D-105) | `{ position, count }` |
| `repayments_viewed` | блок графика в области видимости | `{ upcoming_count_bucket, has_overdue }` |
| `repayment_history_opened` | открыта «История платежей» (с D-108 на главной не шлётся) | `{ has_overdue }` |
| `repayment_details_opened` | открыты детали взноса | `{ status, source }` |
| `repayment_pay_clicked` | нажата «Как оплатить» (D-104) | `{ status }` |
| `repayment_overdue_contact_clicked` | «Написать нам» у взноса со сроком в прошлом (с D-109 не шлётся) | `{}` |

Суммы и название поставщика в события не отправляем — только корзины. `how_to_buy_whatsapp_clicked` с D-100 не используется: кнопки в блоке нет.

---

## 6. Критерии приёмки

- [ ] Три величины согласованы: `available = max(approved − used, 0)`; `used` — сумма непогашенных сделок (из мока); при `used = 0` — текст вместо графика.
- [ ] Форматирование денег по D-006: «SAR 107,500» в EN, «107,500 ر.س» в AR, западные цифры, разделители групп; суммы в `<bdi dir="ltr">` внутри арабского текста.
- [ ] Визуализация доли зеркалится в RTL, цвета из токенов, контраст в обеих темах; величина продублирована текстом (`{percent}% used`).
- [ ] Инструкция «Как оформить покупку» — три шага с номерами, без кнопки (D-108); в тексте нет запрещённых слов.
- [ ] Переход `approved(active) → first_purchase` обновляет шкалу и карточку без перезагрузки; блок инструкции остаётся.
- [ ] `cancelled` и несогласованные данные (A3, A4) не ломают макет и дают нейтральные тексты.
- [ ] График платежей (D-102, D-104): взнос со сроком в прошлом виден на главной первым, со статусом «Overdue» и тёплыми лучами; кнопки «История платежей» на главной нет (D-108); в деталях — «Как оплатить» без описания способа оплаты.
- [ ] Тексты в `ar` и `en`; axe без нарушений; визуализация имеет текстовую альтернативу.
- [ ] Storybook: `LimitBlock` active / not-used / fully-used / cancelled / loading; `HowToBuy` normal / fully-used × AR/EN × light/dark; экстремальные суммы.
- [ ] Playwright: `client_active` → проверка сумм и формата в обеих локалях → `createDeal`+`payDeal` из демо-панели → `first_purchase`.

---

## 7. Заметки для реализации

- Визуализация — простой компонент на SVG/CSS без тяжёлых графических библиотек (бюджет размера); при появлении раздела сделок в фазе 2 решить про библиотеку отдельно.
- `used_share_bucket` вычисляется в слое аналитики, не в компоненте.
- Кнопка WhatsApp — обычная ссылка `wa.me` с `target=_blank`; в IAB WhatsApp открывается сам мессенджер.

## 8. Открытые вопросы

Решено (Кирилл, 2026-11-04): SC7-1 — визуализация доли лимита: горизонтальная полоса (D-037). SC7-2 — истории сделок на `home` в MVP нет, это фаза 2 (подтверждение рамок MVP).

Открытых вопросов по сценарию нет.

## 9. Бенчмарки

Экраны лимита/баланса с долей использования (Mobbin: BNPL, credit line dashboards, MENA) — сессия 8.
