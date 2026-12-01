import { AnimatePresence, motion } from "motion/react";
import { Check, CreditCard, Lock, ShieldCheck, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { AppPortal, ICON_STROKE, TokenCoin, spring, toast } from "@/components/ui";
import { Panel, PanelHead, fmt } from "@/components/studio/kit";
import {
  AI_TOKEN_COST,
  STUDIO_PLANS,
  TOKEN_PACKS,
  studio,
  useStudioTokens,
  type StudioPlanId,
} from "@/lib/studioStore";
import { cx, haptic, tenge, timeAgo } from "@/lib/utils";
import { useStudio } from "./Studio";

type CheckoutOrder =
  | { kind: "pack"; title: string; sub: string; tokens: number; price: number }
  | { kind: "plan"; planId: StudioPlanId; title: string; sub: string; tokens: number; price: number };

export default function Billing() {
  const { d } = useStudio();
  const { balance, plan, planId, logs, spentBy, usedThisMonth } = useStudioTokens(d.v.id);
  const [order, setOrder] = useState<CheckoutOrder | null>(null);

  const totalBudget = Math.max(plan.monthlyTokens, balance + usedThisMonth);
  const remainPct = Math.min(100, Math.max(4, Math.round((balance / totalBudget) * 100)));
  const gensLeft = Math.floor(balance / AI_TOKEN_COST);

  const usageRows = [
    { label: "ИИ-аналитик и разборы", tokens: spentBy.ai },
    { label: "Генерация креативов и фото", tokens: spentBy.creative },
    { label: "Меню-матрица и прогнозы", tokens: spentBy.menu },
  ];
  const maxUsage = Math.max(1, ...usageRows.map((r) => r.tokens));

  return (
    <div className="space-y-4 px-4 pb-16 pt-4">
      {/* 1. Карточка баланса токенов в фирменном #800020 */}
      <div className="relative overflow-hidden rounded-[26px] bg-surface p-5 shadow-[var(--shadow-soft)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[12.5px] font-medium text-ink-2">Баланс токенов · {d.v.name}</div>
            <div className="mt-2 flex items-center gap-2.5">
              <TokenCoin size={30} />
              <span className="text-[34px] font-semibold leading-none tracking-[-0.035em] text-ink t-num">
                {fmt(balance)}
              </span>
            </div>
            <div className="mt-2 text-[12.5px] text-ink-2 t-num">
              Хватит на <b className="font-semibold text-ink">{gensLeft}</b> генераций ИИ · {AI_TOKEN_COST} токенов за запуск
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-[#f9ebef] px-3 py-1 text-[12px] font-semibold text-[#800020]">
            Тариф {plan.name}
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-[12px] text-ink-3 t-num">
            <span>Потрачено за месяц: {fmt(usedThisMonth)}</span>
            <span>Лимит тарифа: {fmt(plan.monthlyTokens)}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper">
            <motion.div
              className="h-full rounded-full bg-[#800020]"
              initial={false}
              animate={{ width: `${remainPct}%` }}
              transition={spring.base}
            />
          </div>
        </div>
      </div>

      {/* 2. Расход токенов (Usage) */}
      <Panel>
        <PanelHead title="Расход токенов" sub={`Всего за 30 дней — ${fmt(usedThisMonth)} токенов`} />
        <div className="mt-3.5 space-y-3">
          {usageRows.map((row) => (
            <div key={row.label}>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-ink-2">{row.label}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-ink t-num">
                  <TokenCoin size={13} /> {fmt(row.tokens)}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper">
                <div
                  className="h-full rounded-full bg-[#800020]/85 transition-all duration-300"
                  style={{ width: `${Math.round((row.tokens / maxUsage) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {/* 3. Докупить токены */}
      <section>
        <div className="mb-2.5 flex items-baseline justify-between px-0.5">
          <h2 className="t-headline">Докупить токены</h2>
          <span className="text-[12px] text-ink-3">Не сгорают</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {TOKEN_PACKS.map((pk) => (
            <button
              key={pk.id}
              type="button"
              onClick={() => {
                haptic(6);
                setOrder({
                  kind: "pack",
                  title: `Пакет +${fmt(pk.tokens)} токенов`,
                  sub: `Мгновенное пополнение баланса ${d.v.name}`,
                  tokens: pk.tokens,
                  price: pk.price,
                });
              }}
              className={cx(
                "press relative flex flex-col justify-between rounded-[20px] bg-surface p-3 text-left shadow-[var(--shadow-hairline)]",
                pk.badge === "Популярный" && "ring-1.5 ring-[#800020]/35",
              )}
            >
              {pk.badge && (
                <span className="mb-2 inline-block w-fit rounded-full bg-[#f9ebef] px-2 py-0.5 text-[10px] font-semibold text-[#800020]">
                  {pk.badge}
                </span>
              )}
              <div className="flex items-center gap-1.5">
                <TokenCoin size={17} />
                <span className="text-[17px] font-semibold tracking-[-0.02em] text-ink t-num">
                  +{fmt(pk.tokens)}
                </span>
              </div>
              <div className="mt-2.5 text-[13px] font-semibold text-ink-2 t-num">{tenge(pk.price)}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Уровни подписки */}
      <section>
        <div className="mb-2.5 px-0.5">
          <h2 className="t-headline">Уровни подписки</h2>
          <p className="mt-0.5 text-[12.5px] text-ink-3">Токены начисляются ежемесячно в день продления</p>
        </div>
        <div className="space-y-2.5">
          {STUDIO_PLANS.map((p) => {
            const current = p.id === planId;
            return (
              <div
                key={p.id}
                className={cx(
                  "rounded-[22px] bg-surface p-4 shadow-[var(--shadow-hairline)]",
                  current && "ring-1.5 ring-[#800020]/40",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[17px] font-semibold tracking-[-0.02em] text-ink">{p.name}</span>
                      {p.popular && !current && (
                        <span className="rounded-full bg-[#f9ebef] px-2 py-0.5 text-[10.5px] font-semibold text-[#800020]">
                          Рекомендуем
                        </span>
                      )}
                      {current && (
                        <span className="rounded-full bg-live-soft px-2 py-0.5 text-[10.5px] font-semibold text-live">
                          Активен
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[12.5px] text-ink-2">{p.tagline}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[16px] font-semibold text-ink t-num">
                      {p.priceMonth === 0 ? "0\u00A0₸" : tenge(p.priceMonth)}
                    </div>
                    {p.priceMonth > 0 && <div className="text-[11px] text-ink-3">в месяц</div>}
                  </div>
                </div>

                <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                  {p.perks.map((perk) => (
                    <li key={perk} className="flex items-center gap-2 text-[13px] text-ink-2">
                      <Check className="size-3.5 shrink-0 text-[#800020]" strokeWidth={2.4} />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  disabled={current}
                  onClick={() => {
                    haptic(8);
                    if (p.priceMonth === 0) {
                      studio.setPlan(d.v.id, p.id);
                      toast({ title: `Перешли на тариф ${p.name}` });
                    } else {
                      setOrder({
                        kind: "plan",
                        planId: p.id,
                        title: `Подписка Hostess Studio · ${p.name}`,
                        sub: `+${fmt(p.monthlyTokens)} токенов сразу и каждый месяц`,
                        tokens: p.monthlyTokens,
                        price: p.priceMonth,
                      });
                    }
                  }}
                  className={cx(
                    "press mt-3.5 flex h-10 w-full items-center justify-center rounded-[14px] text-[13.5px] font-semibold transition-colors",
                    current
                      ? "bg-paper text-ink-3"
                      : p.popular
                        ? "bg-[#800020] text-white shadow-[0_10px_22px_-12px_rgb(128_0_32/0.65)]"
                        : "bg-ink text-white",
                  )}
                >
                  {current ? "Текущий тариф" : p.priceMonth === 0 ? "Выбрать Start" : `Оформить ${p.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. История операций с токенами */}
      <Panel>
        <PanelHead title="История операций" sub="Последние списания и пополнения" />
        <div className="mt-2 divide-y divide-line">
          {logs.slice(0, 8).map((tx) => (
            <div key={tx.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-medium text-ink">{tx.label}</div>
                <div className="text-[11.5px] text-ink-3">{timeAgo(tx.at)}</div>
              </div>
              <span
                className={cx(
                  "inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold t-num",
                  tx.delta > 0 ? "text-live" : "text-ink",
                )}
              >
                {tx.delta > 0 ? `+${fmt(tx.delta)}` : `−${fmt(Math.abs(tx.delta))}`}
                <TokenCoin size={14} />
              </span>
            </div>
          ))}
        </div>
      </Panel>

      <CheckoutModal
        order={order}
        venueName={d.v.name}
        onClose={() => setOrder(null)}
        onPaid={(o) => {
          if (o.kind === "pack") {
            studio.topUpTokens(d.v.id, o.tokens, `Покупка пакета +${fmt(o.tokens)} токенов`);
            toast({ title: `Начислено +${fmt(o.tokens)} токенов`, body: `Баланс ${d.v.name} обновлён` });
          } else {
            studio.setPlan(d.v.id, o.planId);
            toast({ title: `Тариф ${o.planId.toUpperCase()} активирован`, body: `+${fmt(o.tokens)} токенов на балансе` });
          }
          setOrder(null);
        }}
      />
    </div>
  );
}

function CheckoutModal({
  order,
  venueName,
  onClose,
  onPaid,
}: {
  order: CheckoutOrder | null;
  venueName: string;
  onClose: () => void;
  onPaid: (order: CheckoutOrder) => void;
}) {
  const [method, setMethod] = useState<"card" | "kaspi">("card");
  const [cardNum, setCardNum] = useState("4400 4301 8812 4902");
  const [expiry, setExpiry] = useState("08/28");
  const [cvc, setCvc] = useState("742");
  const [holder, setHolder] = useState("SULTAN SOVETOV");
  const [paying, setPaying] = useState(false);

  const formatCard = (val: string) =>
    val
      .replace(/\D/g, "")
      .slice(0, 16)
      .replace(/(\d{4})(?=\d)/g, "$1 ");

  const formatExpiry = (val: string) => {
    const d = val.replace(/\D/g, "").slice(0, 4);
    return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || paying) return;
    haptic(12);
    setPaying(true);
    setTimeout(() => {
      setPaying(false);
      onPaid(order);
    }, 850);
  };

  return (
    <AppPortal>
      <AnimatePresence>
        {order && (
          <motion.div
            className="absolute inset-0 z-[130] flex items-end bg-ink/50 backdrop-blur-[4px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !paying && onClose()}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={spring.sheet}
              onClick={(e) => e.stopPropagation()}
              className="no-scrollbar max-h-[90%] w-full overflow-y-auto rounded-t-[30px] bg-canvas px-5 pt-4 shadow-[0_-24px_60px_-18px_rgb(18_19_22/0.45)]"
              style={{ paddingBottom: "calc(var(--sab) + 24px)" }}
            >
              <div className="mx-auto mb-3.5 h-1 w-9 rounded-full bg-stone-2" />

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="t-title">Оформление и оплата</h3>
                  <p className="mt-0.5 text-[12.5px] text-ink-3">{venueName} · Hostess Studio</p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="press grid size-9 shrink-0 place-items-center rounded-full bg-stone text-ink-2"
                >
                  <X className="size-4" strokeWidth={2.2} />
                </button>
              </div>

              {/* Сводка заказа */}
              <div className="mt-4 flex items-center justify-between gap-3 rounded-[20px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
                <div className="flex min-w-0 items-center gap-3">
                  <TokenCoin size={32} />
                  <div className="min-w-0">
                    <div className="truncate text-[14.5px] font-semibold text-ink">{order.title}</div>
                    <div className="truncate text-[12px] text-ink-3">{order.sub}</div>
                  </div>
                </div>
                <div className="shrink-0 text-[16px] font-semibold text-ink t-num">{tenge(order.price)}</div>
              </div>

              {/* Способ оплаты */}
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-[16px] bg-stone/90 p-1">
                <button
                  type="button"
                  onClick={() => setMethod("card")}
                  className={cx(
                    "flex items-center justify-center gap-1.5 rounded-[12px] py-2 text-[13px] font-semibold transition-colors",
                    method === "card" ? "bg-surface text-ink shadow-[var(--shadow-soft)]" : "text-ink-2",
                  )}
                >
                  <CreditCard className="size-4" strokeWidth={ICON_STROKE} /> Банковская карта
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("kaspi")}
                  className={cx(
                    "flex items-center justify-center gap-1.5 rounded-[12px] py-2 text-[13px] font-semibold transition-colors",
                    method === "kaspi" ? "bg-surface text-ink shadow-[var(--shadow-soft)]" : "text-ink-2",
                  )}
                >
                  <Sparkles className="size-4" strokeWidth={ICON_STROKE} /> Kaspi Pay / счёт
                </button>
              </div>

              <form onSubmit={submit} className="mt-4 space-y-3">
                {method === "card" ? (
                  <>
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-ink-2">Номер карты (Visa / Mastercard / Kaspi Gold)</label>
                      <input
                        value={cardNum}
                        onChange={(e) => setCardNum(formatCard(e.target.value))}
                        inputMode="numeric"
                        placeholder="0000 0000 0000 0000"
                        className="t-mono h-11 w-full rounded-[14px] bg-surface px-3.5 text-[15px] text-ink shadow-[var(--shadow-hairline)] focus:ring-2 focus:ring-[#800020]/25"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-[12px] font-medium text-ink-2">Срок действия</label>
                        <input
                          value={expiry}
                          onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                          inputMode="numeric"
                          placeholder="MM/YY"
                          className="t-mono h-11 w-full rounded-[14px] bg-surface px-3.5 text-[15px] text-ink shadow-[var(--shadow-hairline)] focus:ring-2 focus:ring-[#800020]/25"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[12px] font-medium text-ink-2">CVC / CVV</label>
                        <input
                          value={cvc}
                          onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 3))}
                          inputMode="numeric"
                          type="password"
                          placeholder="•••"
                          className="t-mono h-11 w-full rounded-[14px] bg-surface px-3.5 text-[15px] text-ink shadow-[var(--shadow-hairline)] focus:ring-2 focus:ring-[#800020]/25"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-ink-2">Имя держателя карты</label>
                      <input
                        value={holder}
                        onChange={(e) => setHolder(e.target.value.toUpperCase())}
                        placeholder="NAME SURNAME"
                        className="h-11 w-full rounded-[14px] bg-surface px-3.5 text-[14px] font-medium text-ink shadow-[var(--shadow-hairline)] focus:ring-2 focus:ring-[#800020]/25"
                      />
                    </div>
                  </>
                ) : (
                  <div className="rounded-[18px] bg-surface p-4 text-[13.5px] leading-snug text-ink-2 shadow-[var(--shadow-hairline)]">
                    <div className="font-semibold text-ink">Счёт на оплату для бизнеса (Kaspi Pay / ИП / ТОО)</div>
                    <p className="mt-1">
                      После подтверждения сформируем закрывающие документы (АВР и ЭСФ) и мгновенно начислим{" "}
                      <b className="text-ink">+{fmt(order.tokens)} токенов</b> на баланс {venueName}.
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-2 px-1 text-[11.5px] text-ink-3">
                  <ShieldCheck className="size-4 shrink-0 text-live" />
                  <span>Защищённое соединение · 3-D Secure · отмена подписки в любой момент</span>
                </div>

                <button
                  type="submit"
                  disabled={paying}
                  className="press flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-[#800020] text-[15px] font-semibold text-white shadow-[0_14px_30px_-14px_rgb(128_0_32/0.7)] disabled:opacity-70"
                >
                  <Lock className="size-4" strokeWidth={2} />
                  <span>{paying ? "Обрабатываем платёж…" : `Оплатить ${tenge(order.price)}`}</span>
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
  );
}
