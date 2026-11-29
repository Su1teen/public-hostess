import { motion } from "motion/react";
import { BarChart3, Bell, ChevronRight, Copy, Download, Send, UserPlus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { friends, ME } from "@/data/meta";
import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { sized } from "@/data/images";
import { ICON_STROKE, Img, askNotificationPermission, spring, toast, useOpen } from "@/components/ui";
import { actions, userStore } from "@/lib/store";
import { cx, haptic, savedVerb, shareLink } from "@/lib/utils";

const CODE = "AIGERIM-7Q";
const GOAL = 3;
const CONTACTS = ["Самат", "Жанна", "Асель", "Нурлан", "Камила"];

export function Profile() {
  const s = userStore.use();
  const navigate = useNavigate();
  const open = useOpen();
  const [perm, setPerm] = useState(() => ("Notification" in window ? Notification.permission : "unsupported"));
  const invited = s.invited.length;
  const link = `${location.origin}/?invite=${CODE}`;

  const invite = async (name?: string) => {
    haptic(10);
    const r = await shareLink(
      "Hostess",
      "Смотри, тут все акции и скидки Астаны на одной карте. Заходи по моему приглашению — нам обоим откроются закрытые акции",
      link,
    );
    if (r === "copied") toast({ title: "Ссылка-приглашение скопирована" });
    if (name && r !== "cancelled") {
      actions.invite(name);
      toast({
        title: `${name} — приглашение отправлено`,
        body: invited + 1 >= GOAL ? "Закрытые акции открыты!" : `Ещё ${GOAL - invited - 1} до закрытых акций`,
      });
    }
  };

  return (
    <div className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
      <div className="px-4 pt-safe">
        <div className="mt-3 flex items-center gap-3.5">
          <img
            src={sized(ME.avatar, 160, 160)}
            className="size-[64px] rounded-full object-cover ring-2 ring-surface shadow-[var(--shadow-soft)]"
            alt=""
          />
          <div>
            <h1 className="t-display">{ME.name}</h1>
            <div className="t-caption mt-0.5">Астана · в Hostess с ноября</div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          {[
            ["Сохранено", s.savedPromos.length],
            ["Подписки", s.subscriptions.length],
            ["Друзья", friends.length + invited],
          ].map(([l, n]) => (
            <div key={String(l)} className="rounded-[18px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
              <div className="text-[22px] font-semibold tracking-[-0.02em] t-num">{n}</div>
              <div className="mt-0.5 text-[12px] text-ink-3">{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Сатиновая титановая карта приглашения — без навязчивого бегущего блика */}
      <div className="mt-5 px-4">
        <div className="titanium micro-grain relative overflow-hidden rounded-[26px] p-5 text-ink">
          <div className="relative">
            <div className="flex items-center justify-between">
              <span className="t-micro !text-ink-2">Клубное приглашение</span>
              <span className="t-mono text-[10.5px] font-medium tracking-[0.16em] text-ink-2">
                HOSTESS PASS
              </span>
            </div>
            <h2 className="t-display mt-5">Позовите трёх друзей</h2>
            <p className="mt-1.5 text-[13.5px] leading-snug text-ink-2">
              и откройте закрытые акции с повышенной скидкой — их видят только гости по приглашению
            </p>
            <div className="mt-4 flex gap-1.5">
              {Array.from({ length: GOAL }, (_, i) => (
                <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
                  <motion.div
                    className="h-full rounded-full bg-ink"
                    initial={false}
                    animate={{ width: i < invited ? "100%" : "0%" }}
                    transition={spring.gentle}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1.5 text-[12px] font-medium text-ink-2 t-num">
              {Math.min(invited, GOAL)} из {GOAL} приглашений
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => invite()}
                className="press flex h-11 flex-1 items-center justify-center gap-2 rounded-[14px] bg-ink text-[14px] font-semibold text-white"
              >
                <Send className="size-4" strokeWidth={ICON_STROKE} /> Пригласить
              </button>
              <button
                type="button"
                onClick={async () => {
                  haptic(8);
                  try {
                    await navigator.clipboard.writeText(link);
                    toast({ title: "Код скопирован", body: CODE });
                  } catch {
                    toast({ title: CODE });
                  }
                }}
                className="press flex h-11 items-center gap-2 rounded-[14px] bg-white/75 px-3.5 t-mono text-[13px] font-semibold tracking-wider text-ink"
              >
                {CODE} <Copy className="size-3.5 text-ink-2" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Друзья */}
      <div className="mt-7 px-4">
        <h2 className="t-title">Друзья</h2>
        <div className="mt-3 divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
          {friends.map((f) => {
            const last = promoById[f.savedPromoIds[0]];
            return (
              <div key={f.id} className="flex items-center gap-3 px-3.5 py-2.5">
                <img src={sized(f.avatar, 96, 96)} className="size-11 shrink-0 rounded-full object-cover" alt="" />
                <div className="min-w-0 flex-1">
                  <div className="text-[14.5px] font-semibold tracking-[-0.01em]">{f.name}</div>
                  <div className="truncate text-[12px] text-ink-3">
                    {savedVerb(f.gender)} «{last.title}» · {venueById[last.venueId].name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => open.promo(last)}
                  className="press shrink-0 overflow-hidden rounded-[12px]"
                >
                  <Img src={last.photo} w={100} h={100} className="size-10 object-cover" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="t-micro mt-6 pb-2">Могут быть знакомы</div>
        <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
          {CONTACTS.map((n) => {
            const done = s.invited.includes(n);
            return (
              <div key={n} className="flex items-center gap-3 px-3.5 py-2.5">
                <span className="grid size-9 place-items-center rounded-full bg-paper text-[14px] font-semibold text-ink-2">
                  {n[0]}
                </span>
                <span className="flex-1 text-[14.5px] font-medium">{n}</span>
                <button
                  type="button"
                  disabled={done}
                  onClick={() => invite(n)}
                  className={cx(
                    "press flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors",
                    done ? "bg-live-soft text-live" : "bg-ink text-white",
                  )}
                >
                  {done ? (
                    "Отправлено"
                  ) : (
                    <>
                      <UserPlus className="size-3.5" strokeWidth={2} /> Позвать
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Настройки и Бизнес */}
      <div className="mt-7 space-y-2 px-4">
        <Row
          icon={<Bell className="size-[18px]" strokeWidth={ICON_STROKE} />}
          title="Уведомления об акциях"
          sub={
            perm === "granted"
              ? "Включены"
              : perm === "denied"
                ? "Запрещены в настройках браузера"
                : perm === "unsupported"
                  ? "На iPhone — после «На экран Домой»"
                  : "Нажмите, чтобы включить"
          }
          onClick={async () => setPerm((await askNotificationPermission()) as NotificationPermission)}
        />
        <Row
          icon={<Download className="size-[18px]" strokeWidth={ICON_STROKE} />}
          title="Установить как приложение"
          sub="Поделиться → «На экран Домой» (iPhone) или меню → «Установить» (Android)"
        />
        <Row
          icon={<BarChart3 className="size-[18px] text-accent" strokeWidth={ICON_STROKE} />}
          title="Hostess для заведений"
          sub="Аналитика: просмотры, переходы, время и оценка выручки"
          onClick={() => navigate("/business")}
        />
      </div>

      <p className="mt-6 px-4 text-center text-[11.5px] text-ink-3">
        Демо-версия Public Hostess · Астана
      </p>
    </div>
  );
}

function Row({
  icon,
  title,
  sub,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  onClick?: () => void;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cx(
        "flex w-full items-center gap-3 rounded-[20px] bg-surface p-3 text-left shadow-[var(--shadow-hairline)]",
        onClick && "press",
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-paper text-ink">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-semibold tracking-[-0.01em]">{title}</span>
        <span className="block text-[12px] leading-snug text-ink-3">{sub}</span>
      </span>
      {onClick && <ChevronRight className="size-4 shrink-0 text-ink-3" strokeWidth={2} />}
    </Comp>
  );
}
