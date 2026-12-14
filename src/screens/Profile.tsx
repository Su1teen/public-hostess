import { AnimatePresence, motion } from "motion/react";
import { BarChart3, Bell, Building2, Check, ChevronRight, Copy, Crown, Download, History, Map, Plus, Send, UserPlus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { friends, ME } from "@/data/meta";
import { promos } from "@/data/promos";
import { venueById } from "@/data/venues";
import { loyaltyCards } from "@/data/experiences";
import { sized } from "@/data/images";
import { VenueStoriesGrid } from "@/components/VenueStoriesGrid";
import { SavingsSummaryCard } from "@/components/SavingsChart";
import { FollowingSheet } from "@/components/FollowingSheet";
import { ReservationsList, useReservationsCount } from "@/components/Reservations";
import { ICON_STROKE, Img, ProgressiveBlur, VenueAvatar, askNotificationPermission, spring, toast, useOpen } from "@/components/ui";
import { actions, userStore } from "@/lib/store";
import { cx, haptic, plural, shareLink, tenge } from "@/lib/utils";

const CODE = "AIGERIM-7Q";
const GOAL = 3;
const CONTACTS = ["Самат", "Жанна", "Асель", "Нурлан", "Камила"];

type ProfileTab = "profile" | "friends";

/**
 * Профиль (v4 UX clarity):
 * — 2 ясных раздела: «Профиль» (аккаунт, приглашение, настройки, Hostess Studio)
 *   и «Друзья» (живая карта друзей, фото-кадры из заведений, сохранённое друзьями и контакты).
 * — Ни одна социальная функция не потеряна, и всё живёт в одном логичном месте.
 */
export function Profile() {
  const s = userStore.use();
  const navigate = useNavigate();
  const open = useOpen();
  const [tab, setTab] = useState<ProfileTab>("profile");
  const [followingOpen, setFollowingOpen] = useState(false);
  const [perm, setPerm] = useState(() => ("Notification" in window ? Notification.permission : "unsupported"));
  const invited = s.invited.length;
  const link = `${location.origin}/?invite=${CODE}`;

  const onlineFriends = friends.filter((f) => f.online).length;
  const totalPoints = loyaltyCards.reduce((acc, c) => acc + c.points, 0);
  const reservations = useReservationsCount();
  const followed = s.subscriptions.map((id) => venueById[id]).filter(Boolean);

  const friendsSavedTop = promos.filter((p) => friends.some((x) => x.savedPromoIds.includes(p.id))).slice(0, 4);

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
              className="size-[64px] rounded-full object-cover ring-2 ring-[#e5b95c] shadow-[var(--shadow-soft)]"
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
            <div className="t-caption mt-0.5">@aigerim · Астана</div>
          </div>
        </div>
      </div>

      {/* 2 ясных переключателя: Профиль | Друзья */}
      <div className="sticky top-0 z-10 px-5 py-3.5">
        <ProgressiveBlur edge="top" height={64} tint="#faf9f6" />
        <div className="relative flex rounded-[16px] bg-stone/90 p-1 backdrop-blur-md">
          {(
            [
              { id: "profile", label: "Профиль" },
              { id: "friends", label: "Друзья", count: onlineFriends },
            ] as const
          ).map((t) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  haptic(5);
                  setTab(t.id);
                }}
                className={cx(
                  "relative flex-1 rounded-[12px] py-2 text-[13px] font-semibold transition-colors",
                  on ? "text-ink" : "text-ink-3",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="profile-seg"
                    transition={spring.base}
                    className="absolute inset-0 rounded-[12px] bg-surface shadow-[var(--shadow-soft)]"
                  />
                )}
                <span className="relative inline-flex items-center justify-center gap-1.5">
                  {t.label}
                  {"count" in t && (
                    <span className={cx("text-[11.5px] t-num", on ? "text-live" : "text-ink-3")}>
                      {t.count}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {tab === "profile" && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* 3 главные цифры аккаунта */}
            <div className="px-5">
              <div className="grid grid-cols-3 divide-x divide-line rounded-[22px] bg-surface py-4 text-center shadow-[var(--shadow-hairline)]">
                <button type="button" onClick={() => navigate("/saved")} className="press px-2">
                  <div className="text-[18px] font-semibold tracking-[-0.02em] text-ink t-num">{tenge(totalPoints)}</div>
                  <div className="mt-0.5 text-[12px] text-ink-3">Бонусами</div>
                </button>
                <button type="button" onClick={() => navigate("/history?tab=following")} className="press px-2">
                  <div className="text-[18px] font-semibold tracking-[-0.02em] text-[#800020] t-num">{s.subscriptions.length}</div>
                  <div className="mt-0.5 text-[12px] text-ink-3">Подписки</div>
                </button>
                <button type="button" onClick={() => navigate("/history?tab=bookings")} className="press px-2">
                  <div className="text-[18px] font-semibold tracking-[-0.02em] text-live t-num">{reservations}</div>
                  <div className="mt-0.5 text-[12px] text-ink-3">Брони</div>
                </button>
              </div>
            </div>

            {/* Главная статистика месяца — подробности на отдельном экране */}
            <div className="mt-4 px-5">
              <SavingsSummaryCard onOpen={() => navigate("/history")} />
            </div>

            {/* Мои брони */}
            <section className="mt-7 px-5">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="t-title">Мои брони</h2>
                <button
                  type="button"
                  onClick={() => navigate("/history?tab=bookings")}
                  className="press text-[13px] font-semibold text-[#800020]"
                >
                  Все
                </button>
              </div>
              <ReservationsList limit={3} />
            </section>

            {/* Подписки — аватары с ✓, тап открывает место */}
            <section className="mt-7">
              <div className="mb-3 flex items-baseline justify-between px-5">
                <h2 className="t-title">
                  Подписки <span className="text-ink-3 t-num">{s.subscriptions.length}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => navigate("/history?tab=following")}
                  className="press text-[13px] font-semibold text-[#800020]"
                >
                  Управлять
                </button>
              </div>
              <div className="rail gap-3 px-5 pb-1">
                {followed.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => open.venue(v)}
                    className="press flex w-[62px] shrink-0 flex-col items-center gap-1"
                  >
                    <span className="relative">
                      <VenueAvatar venue={v} size={54} ring />
                      <span className="absolute -bottom-0.5 -right-0.5 grid size-[18px] place-items-center rounded-full bg-[#800020] text-white ring-2 ring-canvas">
                        <Check className="size-2.5" strokeWidth={3.2} />
                      </span>
                    </span>
                    <span className="w-full truncate text-center text-[10.5px] font-medium text-ink-2">{v.name}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setFollowingOpen(true)}
                  className="press flex w-[62px] shrink-0 flex-col items-center gap-1"
                >
                  <span className="grid size-[54px] place-items-center rounded-full border-[1.5px] border-dashed border-ink-3/50 text-ink-2">
                    <Plus className="size-5" strokeWidth={2} />
                  </span>
                  <span className="w-full truncate text-center text-[10.5px] font-medium text-ink-3">Найти ещё</span>
                </button>
              </div>
            </section>

            {/* Настройки и разделы */}
            <div className="mt-7 px-5">
              <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                <Row
                  icon={<History className="size-[18px]" strokeWidth={ICON_STROKE} />}
                  title="История и экономия"
                  sub="Покупки по месяцам, брони, подписки, ваш вкус"
                  onClick={() => navigate("/history")}
                />
                <Row
                  icon={<Bell className="size-[18px]" strokeWidth={ICON_STROKE} />}
                  title="Уведомления"
                  sub={
                    perm === "granted"
                      ? "Включены · о подписках и истекающих лайках"
                      : perm === "denied"
                        ? "Запрещены в настройках браузера"
                        : perm === "unsupported"
                          ? "Доступны после установки на экран «Домой»"
                          : "Нажмите, чтобы включить"
                  }
                  onClick={async () => setPerm((await askNotificationPermission()) as NotificationPermission)}
                />
                <Row
                  icon={<Download className="size-[18px]" strokeWidth={ICON_STROKE} />}
                  title="Установить на экран «Домой»"
                  sub="Через «Поделиться» в Safari или меню Chrome"
                />
              </div>
            </div>

            {/* Отдельный блок для владельцев заведений (Studio остаётся неизменным как референс) */}
            <div className="mt-6 px-5">
              <div className="mb-2 px-1 text-[12.5px] font-semibold text-ink-3">Для заведений</div>
              <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                <Row
                  icon={<Building2 className="size-[18px] text-[#800020]" strokeWidth={ICON_STROKE} />}
                  title="Войти как бизнес"
                  sub="Очередь постов, креативы, аналитика, брони и ИИ"
                  onClick={() => {
                    haptic(8);
                    actions.setRole("business");
                    navigate("/biz");
                  }}
                />
                <Row
                  icon={<BarChart3 className="size-[18px] text-ink" strokeWidth={ICON_STROKE} />}
                  title="Hostess Studio"
                  sub="ИИ-аналитик, креативы, меню, финансы и маркетинг"
                  onClick={() => navigate("/business")}
                />
              </div>
            </div>

            <p className="mt-7 px-5 text-center text-[11.5px] text-ink-3">Hostess · Астана</p>
          </motion.div>
        )}

        {tab === "friends" && (
          <motion.div
            key="friends"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Сатиновая титановая карта приглашения */}
            <div className="mb-7 px-5">
              <div className="titanium micro-grain relative overflow-hidden rounded-[26px] p-5 text-ink">
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-ink-2">Клубное приглашение</span>
                    <span className="t-mono text-[10.5px] font-medium tracking-[0.14em] text-ink-2">HOSTESS PASS</span>
                  </div>
                  <h2 className="t-title mt-3.5">Позовите трёх друзей</h2>
                  <p className="mt-1 text-[13.5px] leading-snug text-ink-2 text-pretty">
                    Откроются закрытые ужины и ранний доступ к вечерним боксам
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

            {/* Переход на живую карту друзей */}
            <div className="mb-7 px-5">
              <button
                type="button"
                onClick={() => {
                  haptic(8);
                  navigate("/map?friends=1");
                }}
                className="press flex w-full items-center gap-3.5 rounded-[24px] bg-ink p-4 text-left text-white shadow-[0_18px_38px_-18px_rgb(18_19_22/0.55)]"
              >
                <div className="flex shrink-0 -space-x-2.5">
                  {friends
                    .filter((f) => f.online)
                    .slice(0, 4)
                    .map((f) => (
                      <img
                        key={f.id}
                        src={sized(f.avatar, 64, 64)}
                        className="size-9 shrink-0 rounded-full border-2 border-ink object-cover"
                        alt=""
                      />
                    ))}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-semibold">Карта друзей</div>
                  <div className="text-[12.5px] text-white/65">{onlineFriends} онлайн прямо сейчас</div>
                </div>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-white">
                  <Map className="size-4" strokeWidth={ICON_STROKE} />
                </span>
              </button>
            </div>

            {/* Живые кадры друзей */}
            <VenueStoriesGrid />

            {/* Друзья сохранили на этой неделе */}
            <section className="mb-8 px-5">
              <div className="mb-3">
                <h2 className="t-title">Сохранили на этой неделе</h2>
                <div className="t-caption mt-0.5">
                  {plural(onlineFriends, ["друг", "друга", "друзей"])} онлайн · всего {friends.length}
                </div>
              </div>
              <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                {friendsSavedTop.map((p) => {
                  const who = friends.filter((x) => x.savedPromoIds.includes(p.id));
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => open.promo(p)}
                      className="press flex w-full items-center gap-3 p-3 text-left"
                    >
                      <Img src={p.photo} w={120} h={120} className="size-12 shrink-0 rounded-[13px] object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold text-ink">{p.title}</span>
                        <span className="block truncate text-[12px] text-ink-3">
                          {who.map((x) => x.name).join(", ")} · {venueById[p.venueId].name}
                        </span>
                      </span>
                      <span className="rounded-full bg-paper px-2.5 py-1 text-[12px] font-semibold text-ink t-num">
                        {p.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Контакты для приглашения */}
            <div className="px-5">
              <h2 className="t-title mb-3">Позвать друзей</h2>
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
          </motion.div>
        )}
      </AnimatePresence>

      <FollowingSheet open={followingOpen} onClose={() => setFollowingOpen(false)} />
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
