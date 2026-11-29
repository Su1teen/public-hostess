import { motion } from "motion/react";
import { BarChart3, Bell, ChevronRight, Copy, Crown, Download, Map, Send, UserPlus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { friends, ME } from "@/data/meta";
import { dropById, loyaltyCards } from "@/data/experiences";
import { sized } from "@/data/images";
import { ICON_STROKE, askNotificationPermission, spring, toast } from "@/components/ui";
import { actions, userStore } from "@/lib/store";
import { cx, haptic, shareLink, tenge } from "@/lib/utils";

const CODE = "AIGERIM-7Q";
const GOAL = 3;
const CONTACTS = ["Самат", "Жанна", "Асель", "Нурлан", "Камила"];

/**
 * Профиль (v3 — Apple Games × Turf restraint):
 * — одна чистая горизонтальная полоса цифр вместо 4 разномастных коробок;
 * — титановая карта приглашения;
 * — 1 спокойный список настроек и бизнеса (сторис друзей переехали в линзу «Друзья» на главной).
 */
export function Profile() {
  const s = userStore.use();
  const navigate = useNavigate();
  const [perm, setPerm] = useState(() => ("Notification" in window ? Notification.permission : "unsupported"));
  const invited = s.invited.length;
  const link = `${location.origin}/?invite=${CODE}`;

  const totalPoints = loyaltyCards.reduce((acc, c) => acc + c.points, 0);
  const rescuedBoxes = 12 + s.reservedDrops.length;
  const savedFromDrops =
    48600 +
    s.reservedDrops.reduce((acc, r) => {
      const d = dropById[r.dropId];
      return acc + (d ? d.originalPrice - d.dropPrice : 0);
    }, 0);

  const invite = async (name?: string) => {
    haptic(10);
    const r = await shareLink(
      "Hostess",
      "Смотри, тут все акции, вечерние боксы и события Астаны на одной карте. Заходи по моему приглашению — нам обоим откроются закрытые акции",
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
      {/* Шапка профиля */}
      <div className="px-5 pt-safe">
        <div className="mt-4 flex items-center gap-4">
          <div className="relative shrink-0">
            <img
              src={sized(ME.avatar, 160, 160)}
              className="size-[68px] rounded-full object-cover ring-2 ring-[#e5b95c] shadow-[var(--shadow-soft)]"
              alt=""
            />
            <span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-ink text-[#e5b95c] ring-2 ring-canvas">
              <Crown className="size-3.5" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="t-display truncate">{ME.name}</h1>
              <span className="rounded-full bg-ink px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#e5b95c]">
                Platinum
              </span>
            </div>
            <div className="t-caption mt-0.5">@aigerim · Астана · сэкономлено {tenge(savedFromDrops)}</div>
          </div>
        </div>

        {/* Одна спокойная полоса статистики с тонкими разделителями */}
        <div className="mt-6 grid grid-cols-3 divide-x divide-line border-y border-line py-4 text-center">
          <button type="button" onClick={() => navigate("/saved")} className="press px-2">
            <div className="text-[20px] font-semibold tracking-[-0.02em] text-ink t-num">
              {(totalPoints / 1000).toFixed(1)}k ₸
            </div>
            <div className="mt-0.5 text-[12px] text-ink-3">Баллов</div>
          </button>
          <div className="px-2">
            <div className="text-[20px] font-semibold tracking-[-0.02em] text-[#b45309] t-num">{rescuedBoxes}</div>
            <div className="mt-0.5 text-[12px] text-ink-3">Боксов</div>
          </div>
          <button type="button" onClick={() => navigate("/map?friends=1")} className="press px-2">
            <div className="text-[20px] font-semibold tracking-[-0.02em] text-live t-num">
              {friends.filter((f) => f.online).length}
            </div>
            <div className="mt-0.5 text-[12px] text-ink-3">Друзей онлайн</div>
          </button>
        </div>
      </div>

      {/* Сатиновая титановая карта приглашения */}
      <div className="mt-7 px-5">
        <div className="titanium micro-grain relative overflow-hidden rounded-[26px] p-5 text-ink">
          <div className="relative">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-ink-2">Клубное приглашение</span>
              <span className="t-mono text-[10.5px] font-medium tracking-[0.14em] text-ink-2">HOSTESS PASS</span>
            </div>
            <h2 className="t-display mt-4">Позовите трёх друзей</h2>
            <p className="mt-1.5 text-[13.5px] leading-snug text-ink-2">
              и откройте закрытые ужины Hostess Elite с повышенным кэшбэком до 15%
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

      {/* Контакты для приглашения */}
      <div className="mt-8 px-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="t-title">Позвать друзей</h2>
          <button
            type="button"
            onClick={() => navigate("/map?friends=1")}
            className="press inline-flex items-center gap-1 text-[12.5px] font-semibold text-live"
          >
            <Map className="size-3.5" /> Друзья на карте
          </button>
        </div>
        <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
          {CONTACTS.map((n) => {
            const done = s.invited.includes(n);
            return (
              <div key={n} className="flex items-center gap-3 px-4 py-3">
                <span className="grid size-9 place-items-center rounded-full bg-paper text-[14px] font-semibold text-ink-2">
                  {n[0]}
                </span>
                <span className="flex-1 text-[14.5px] font-medium">{n}</span>
                <button
                  type="button"
                  disabled={done}
                  onClick={() => invite(n)}
                  className={cx(
                    "press flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors",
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

      {/* Настройки и Бизнес — единый аккуратный список */}
      <div className="mt-8 px-5">
        <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
          <Row
            icon={<BarChart3 className="size-[18px] text-accent" strokeWidth={ICON_STROKE} />}
            title="Hostess для заведений"
            sub="Аналитика, AI Poster Studio и спасённая выручка"
            onClick={() => navigate("/business")}
          />
          <Row
            icon={<Bell className="size-[18px]" strokeWidth={ICON_STROKE} />}
            title="Уведомления о дропах и акциях"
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
        </div>
      </div>

      <p className="mt-7 px-5 text-center text-[11.5px] text-ink-3">Public Hostess × Elite · Астана</p>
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
      className={cx("flex w-full items-center gap-3.5 px-4 py-3.5 text-left", onClick && "press")}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-paper text-ink">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-semibold tracking-[-0.01em]">{title}</span>
        <span className="block text-[12px] leading-snug text-ink-3">{sub}</span>
      </span>
      {onClick && <ChevronRight className="size-4 shrink-0 text-ink-3" strokeWidth={2} />}
    </Comp>
  );
}
