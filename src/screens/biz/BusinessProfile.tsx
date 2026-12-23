import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeftRight,
  BarChart3,
  Camera,
  Check,
  Clock,
  Eye,
  EyeOff,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { venueById, venues } from "@/data/venues";
import { promosOfVenue } from "@/data/promos";
import { photo } from "@/data/images";
import { DISH_CLASS, studioFor, WORDS } from "@/data/studio";
import { CreativeCanvas } from "@/components/studio/CreativeCanvas";
import { Delta, Panel, PanelHead, fmt, kzt, mln, pct } from "@/components/studio/kit";
import { ICON_STROKE, Img, VenueAvatar, spring, toast } from "@/components/ui";
import { useEvents, venueStats } from "@/lib/analytics";
import { actions, liveFollowersCount, userStore } from "@/lib/store";
import {
  applyVenueOverride,
  bizActions,
  businessStore,
  formatDuration,
  useVenueScheduledPosts,
  POST_STAGES,
} from "@/lib/businessStore";
import { compact, cx, haptic, tenge } from "@/lib/utils";

const COVER_PRESETS = [
  photo("pizza"),
  photo("rooftop"),
  photo("fineDining"),
  photo("hoodie1"),
  photo("blazer1"),
  photo("nike1"),
  photo("adidas1"),
  photo("terraceHall"),
];

/**
 * Профиль бизнеса:
 * — выглядит как публичная страница заведения в приложении, но с редактированием шапки, названия, описания, часов и постов;
 * — содержит вкладку «Детальная аналитика» прямо внутри профиля (P&L, юнит-экономика, матрица меню/товаров, подписчики).
 */
export function BusinessProfile() {
  const navigate = useNavigate();
  const activeVenueId = businessStore.use((s) => s.activeVenueId);
  const overrides = businessStore.use((s) => s.overrides);
  const hiddenByVenue = businessStore.use((s) => s.hiddenPromoIds);
  const subs = userStore.use((s) => s.subscriptions);
  const events = useEvents();

  const rawVenue = venueById[activeVenueId] ?? venues[0];
  const venue = useMemo(() => applyVenueOverride(rawVenue, overrides), [rawVenue, overrides]);
  const d = useMemo(() => studioFor(venue), [venue]);
  const followers = liveFollowersCount(venue, subs);
  const stats = useMemo(() => venueStats(venue.id, events, followers), [venue.id, events, followers]);
  const promos = useMemo(() => promosOfVenue(venue.id), [venue.id]);
  const hiddenIds = hiddenByVenue[venue.id] ?? [];
  const customPosts = useVenueScheduledPosts(venue.id);

  const [tab, setTab] = useState<"page" | "deep">("page");
  const [editing, setEditing] = useState(false);

  // Поля формы редактирования
  const [name, setName] = useState(venue.name);
  const [cuisine, setCuisine] = useState(venue.cuisine);
  const [why, setWhy] = useState(venue.why);
  const [about, setAbout] = useState(venue.about);
  const [hours, setHours] = useState(venue.hours);
  const [address, setAddress] = useState(venue.address);
  const [coverPhoto, setCoverPhoto] = useState(venue.photos[0]);

  const openEdit = () => {
    setName(venue.name);
    setCuisine(venue.cuisine);
    setWhy(venue.why);
    setAbout(venue.about);
    setHours(venue.hours);
    setAddress(venue.address);
    setCoverPhoto(venue.photos[0]);
    setEditing(true);
    haptic(6);
  };

  const saveEdit = () => {
    haptic(10);
    bizActions.updateVenueProfile(venue.id, { name, cuisine, why, about, hours, address, coverPhoto });
    setEditing(false);
    toast({ title: "Профиль обновлён", body: "Изменения сразу видны и гостям в приложении" });
  };

  const W = WORDS[d.vertical];
  const isClothes = venue.category === "clothes" || venue.category === "tech";

  return (
    <div className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
      {/* Обложка / шапка заведения (как на публичной странице) */}
      <div className="relative h-[250px] overflow-hidden bg-stone">
        <Img src={editing ? coverPhoto : venue.photos[0]} w={900} h={600} eager className="size-full object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#faf9f6] via-black/15 to-black/35" />

        <div className="absolute inset-x-4 top-0 flex items-center justify-between pt-safe">
          <span className="frost-dark rounded-full px-3 py-1.5 text-[12px] font-semibold text-white">
            Профиль заведения
          </span>
          {!editing ? (
            <button
              type="button"
              onClick={openEdit}
              className="press frost inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-ink"
            >
              <Pencil className="size-3.5" strokeWidth={2} />
              Редактировать
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="press frost grid size-9 place-items-center rounded-full text-ink"
                aria-label="Отмена"
              >
                <X className="size-4" />
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="press inline-flex h-9 items-center gap-1.5 rounded-full bg-[#800020] px-3.5 text-[12.5px] font-semibold text-white shadow-md"
              >
                <Check className="size-3.5" strokeWidth={2.4} />
                Сохранить
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Инфо-блок */}
      <div className="relative -mt-10 px-5">
        <div className="flex items-end gap-3.5">
          <VenueAvatar venue={venue} size={62} ring />
          <div className="min-w-0 flex-1 pb-0.5">
            <h1 className="truncate text-[24px] font-semibold leading-tight tracking-[-0.03em] text-ink">
              {venue.name}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-ink-2 t-num">
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Star className="size-3.5 fill-ink text-ink" /> {venue.rating}
              </span>
              <span>· {compact(followers)} подписчиков</span>
              <span>· {venue.hours}</span>
            </div>
          </div>
        </div>

        {/* 2 вкладки: Страница заведения | Детальная аналитика */}
        <div className="mt-4 flex rounded-[16px] bg-stone/90 p-1">
          {(
            [
              { id: "page", label: "Страница и посты" },
              { id: "deep", label: "Детальная аналитика" },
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
                  "relative flex-1 rounded-[12px] py-2 text-[12.5px] font-semibold transition-colors",
                  on ? "text-ink" : "text-ink-3",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="biz-profile-seg"
                    transition={spring.base}
                    className="absolute inset-0 rounded-[12px] bg-surface shadow-[var(--shadow-soft)]"
                  />
                )}
                <span className="relative">{t.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {tab === "page" && (
            <motion.div
              key="page"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="mt-4 space-y-5"
            >
              {/* Панель редактирования шапки, названия, описания и часов */}
              {editing ? (
                <Panel className="space-y-3.5">
                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-ink-2">
                      <Camera className="size-3.5 text-ink-3" /> Обложка шапки
                    </div>
                    <div className="rail -mx-4 gap-2 px-4">
                      {Array.from(new Set([...rawVenue.photos, ...COVER_PRESETS])).map((url, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            haptic(4);
                            setCoverPhoto(url);
                          }}
                          className={cx(
                            "press h-14 w-20 shrink-0 overflow-hidden rounded-[12px] ring-2 ring-offset-1 ring-offset-surface",
                            coverPhoto === url ? "ring-[#800020]" : "ring-transparent",
                          )}
                        >
                          <img src={`${url}?auto=format&fit=crop&w=180&h=120&q=70`} alt="" className="size-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-ink-2">Название заведения</label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-11 w-full rounded-[14px] bg-paper px-3.5 text-[14px] font-semibold text-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-ink-2">Подзаголовок / кухня</label>
                    <input
                      value={cuisine}
                      onChange={(e) => setCuisine(e.target.value)}
                      className="h-10 w-full rounded-[14px] bg-paper px-3.5 text-[13.5px] text-ink"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[12px] font-semibold text-ink-2">Часы работы</label>
                      <input
                        value={hours}
                        onChange={(e) => setHours(e.target.value)}
                        className="h-10 w-full rounded-[14px] bg-paper px-3 text-[13px] text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] font-semibold text-ink-2">Адрес</label>
                      <input
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="h-10 w-full rounded-[14px] bg-paper px-3 text-[13px] text-ink"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-ink-2">Главная фишка</label>
                    <input
                      value={why}
                      onChange={(e) => setWhy(e.target.value)}
                      className="h-10 w-full rounded-[14px] bg-paper px-3.5 text-[13.5px] text-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-ink-2">О заведении</label>
                    <textarea
                      rows={3}
                      value={about}
                      onChange={(e) => setAbout(e.target.value)}
                      className="w-full rounded-[14px] bg-paper p-3 text-[13.5px] leading-snug text-ink"
                    />
                  </div>
                  {overrides[venue.id] && (
                    <button
                      type="button"
                      onClick={() => {
                        bizActions.resetVenueProfile(venue.id);
                        setEditing(false);
                        toast({ title: "Исходные данные восстановлены" });
                      }}
                      className="press inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-3"
                    >
                      <RotateCcw className="size-3.5" /> Сбросить правки
                    </button>
                  )}
                </Panel>
              ) : (
                <div className="rounded-[22px] bg-surface p-4 shadow-[var(--shadow-hairline)]">
                  <div className="text-[14.5px] font-semibold leading-snug text-ink">{venue.why}</div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{venue.about}</p>
                  <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-[13px] text-ink-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="size-4 shrink-0 text-ink-3" strokeWidth={ICON_STROKE} />
                      <span>{venue.address}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="size-4 shrink-0 text-ink-3" strokeWidth={ICON_STROKE} />
                      <span>Ежедневно {venue.hours}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Посты и акции на странице с управлением */}
              <section>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="t-title">Посты в ленте</h2>
                  <button
                    type="button"
                    onClick={() => navigate("/biz/creatives?create=post")}
                    className="press inline-flex h-8 items-center gap-1 rounded-full bg-ink px-3 text-[12px] font-semibold text-white"
                  >
                    <Plus className="size-3.5" strokeWidth={2.4} />
                    Новый пост
                  </button>
                </div>

                <div className="space-y-2.5">
                  {/* Созданные креативы */}
                  {customPosts.map((post) => (
                    <div
                      key={post.id}
                      className="flex items-center gap-3 rounded-[20px] bg-surface p-2.5 shadow-[var(--shadow-soft)]"
                    >
                      <div className="w-[58px] shrink-0 overflow-hidden rounded-[12px]">
                        <CreativeCanvas spec={post.spec} photoWidth={180} rounded={false} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-full bg-[#f9ebef] px-2 py-0.5 text-[10.5px] font-semibold text-[#800020]">
                            {POST_STAGES.find((st) => st.id === post.status)?.short ?? "В очереди"}
                          </span>
                          <span className="text-[11px] text-ink-3 t-num">{formatDuration(post.durationHours)}</span>
                        </div>
                        <div className="mt-0.5 truncate text-[14px] font-semibold text-ink">{post.spec.headline}</div>
                        <div className="text-[12px] text-ink-3 t-num">
                          {post.spec.badge} {post.price ? `· ${tenge(post.price)}` : ""}
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Удалить пост"
                        onClick={() => {
                          haptic(6);
                          bizActions.removeScheduledPost(post.id);
                          toast({ title: "Пост удалён" });
                        }}
                        className="press grid size-9 shrink-0 place-items-center rounded-full bg-paper text-ink-3"
                      >
                        <Trash2 className="size-4" strokeWidth={ICON_STROKE} />
                      </button>
                    </div>
                  ))}

                  {/* Акции каталога с возможностью скрыть/показать */}
                  {promos.map((p) => {
                    const hidden = hiddenIds.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        className={cx(
                          "flex items-center gap-3 rounded-[20px] bg-surface p-2.5 shadow-[var(--shadow-hairline)] transition-opacity",
                          hidden && "opacity-55",
                        )}
                      >
                        <Img src={p.photo} w={160} h={160} className="size-[60px] shrink-0 rounded-[14px] object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[14px] font-semibold text-ink">{p.title}</div>
                          <div className="mt-0.5 text-[12px] text-ink-3 t-num">
                            {p.badge} · {tenge(p.pricePerPerson)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            haptic(6);
                            bizActions.toggleHiddenPromo(venue.id, p.id);
                            toast({ title: hidden ? "Пост возвращён в ленту" : "Пост скрыт из ленты" });
                          }}
                          aria-label={hidden ? "Показать пост" : "Скрыть пост"}
                          className="press grid size-9 shrink-0 place-items-center rounded-full bg-paper text-ink"
                        >
                          {hidden ? <EyeOff className="size-4 text-ink-3" /> : <Eye className="size-4" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Предпросмотр Меню / Товаров */}
              {venue.menu && venue.menu.length > 0 && (
                <section>
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <h2 className="t-title">{isClothes ? "Товары витрины" : "Меню"}</h2>
                    <span className="text-[12px] text-ink-3 t-num">
                      {venue.menu.reduce((sum, s) => sum + s.items.length, 0)} позиций
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {venue.menu
                      .flatMap((s) => s.items)
                      .slice(0, 4)
                      .map((it) => (
                        <div
                          key={it.name}
                          className="overflow-hidden rounded-[18px] bg-surface p-2.5 shadow-[var(--shadow-hairline)]"
                        >
                          {it.photo && (
                            <Img src={it.photo} w={260} h={240} className="mb-2 aspect-[4/3.6] w-full rounded-[12px] object-cover" />
                          )}
                          <div className="line-clamp-1 text-[13px] font-semibold text-ink">{it.name}</div>
                          <div className="mt-0.5 text-[13px] font-semibold text-ink-2 t-num">{tenge(it.price)}</div>
                        </div>
                      ))}
                  </div>
                </section>
              )}

              {/* Переключение режима */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    haptic(8);
                    actions.setRole("guest");
                    navigate(`/venue/${venue.id}`);
                  }}
                  className="press flex h-11 w-full items-center justify-center gap-2 rounded-[15px] bg-surface text-[13.5px] font-semibold text-ink shadow-[var(--shadow-hairline)]"
                >
                  <Eye className="size-4 text-ink-2" strokeWidth={ICON_STROKE} />
                  Посмотреть глазами гостя
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptic(8);
                    actions.setRole("guest");
                    navigate("/", { replace: true });
                  }}
                  className="press flex h-11 w-full items-center justify-center gap-2 rounded-[15px] bg-paper text-[13.5px] font-semibold text-ink-2"
                >
                  <ArrowLeftRight className="size-4" strokeWidth={ICON_STROKE} />
                  Перейти в режим «Гость»
                </button>
              </div>
            </motion.div>
          )}

          {tab === "deep" && (
            <motion.div
              key="deep"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="mt-4 space-y-4"
            >
              {/* Финансовая сводка P&L и юнит-экономика */}
              <Panel>
                <PanelHead
                  title="Юнит-экономика и P&L"
                  sub="Глубокий финансовый срез за месяц"
                  action={<BarChart3 className="size-4 text-[#800020]" />}
                />
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {[
                    { label: "Средний чек", val: kzt(d.kpi.avgCheck), delta: 4.2 },
                    { label: "EBITDA маржа", val: pct(d.kpi.ebitdaPct), delta: 1.8 },
                    { label: "Себестоимость", val: pct(d.kpi.foodCost), delta: -1.1, invert: true },
                    { label: "LTV / CAC", val: `${(d.kpi.ltv / Math.max(1, d.kpi.cac)).toFixed(1).replace(".", ",")}×` },
                    { label: "Безубыточность", val: `${fmt(Math.ceil(d.kpi.breakevenGuests / 30))}/день` },
                    { label: "Повторные визиты", val: pct(d.kpi.repeatRate), delta: 3.4 },
                  ].map((m) => (
                    <div key={m.label} className="rounded-[16px] bg-paper p-3">
                      <div className="text-[11.5px] text-ink-3">{m.label}</div>
                      <div className="mt-1 flex items-baseline gap-1.5 text-[17px] font-semibold text-ink t-num">
                        {m.val}
                        {m.delta !== undefined && <Delta value={m.delta} invert={m.invert} />}
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              {/* Аудитория и подписчики */}
              <Panel>
                <PanelHead title="Аудитория и вовлечение" sub="Эффект подписок в ленте Hostess" />
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-[15px] bg-paper p-3">
                    <div className="text-[17px] font-semibold text-[#800020] t-num">{compact(followers)}</div>
                    <div className="mt-0.5 text-[11px] text-ink-3">Подписчики</div>
                  </div>
                  <div className="rounded-[15px] bg-paper p-3">
                    <div className="text-[17px] font-semibold text-ink t-num">{fmt(stats.saves)}</div>
                    <div className="mt-0.5 text-[11px] text-ink-3">Сохранений</div>
                  </div>
                  <div className="rounded-[15px] bg-paper p-3">
                    <div className="text-[17px] font-semibold text-live t-num">{stats.avgDwell} с</div>
                    <div className="mt-0.5 text-[11px] text-ink-3">Ср. время</div>
                  </div>
                </div>
              </Panel>

              {/* Матрица маржинальности позиций */}
              <Panel>
                <PanelHead title={`Матрица ${W.menu.toLowerCase()}`} sub="Звёзды, лошадки, загадки и балласт" />
                <div className="mt-3 divide-y divide-line">
                  {d.menu.slice(0, 7).map((item) => {
                    const cls = DISH_CLASS[item.cls];
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <div className="truncate text-[13.5px] font-semibold text-ink">{item.name}</div>
                          <div className="text-[11.5px] text-ink-3 t-num">
                            {kzt(item.price)} · себест. {kzt(item.cost)} · {item.sold30} шт/мес
                          </div>
                        </div>
                        <div className="text-right">
                          <span
                            className="inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                            style={{ background: `${cls.color}18`, color: cls.color }}
                          >
                            {cls.label}
                          </span>
                          <div className="mt-0.5 text-[11.5px] font-semibold text-ink-2 t-num">
                            {mln(item.margin * item.sold30)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Panel>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
