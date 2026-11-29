import { motion } from "motion/react";
import { BarChart3, Bell, ChevronRight, Copy, Download, Send, UserPlus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { friends, ME } from "@/data/meta";
import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { sized } from "@/data/images";
import { Img, askNotificationPermission, spring, toast, useOpen } from "@/components/ui";
import { actions, userStore } from "@/lib/store";
import { cx, haptic, shareLink } from "@/lib/utils";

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
    const r = await shareLink("Hostess", `Смотри, тут все акции Астаны на карте. Заходи по моему приглашению — нам обоим откроются секретные акции`, link);
    if (r === "copied") toast({ title: "Ссылка-приглашение скопирована" });
    if (name && r !== "cancelled") {
      actions.invite(name);
      toast({ title: `${name} приглашён(а)`, body: invited + 1 >= GOAL ? "Секретные акции открыты!" : `Ещё ${GOAL - invited - 1} — и откроются секретные акции` });
    }
  };

  return (
    <div className="scroll-y no-scrollbar h-full pb-nav">
      <div className="px-4 pt-safe">
        <div className="mt-3 flex items-center gap-4">
          <motion.img initial={{ scale: 0.8 }} animate={{ scale: 1 }} src={sized(ME.avatar, 160, 160)} className="size-[72px] rounded-full object-cover ring-4 ring-stone" alt="" />
          <div>
            <h1 className="t-display">{ME.name}</h1>
            <div className="t-caption">Астана · в Hostess с ноября</div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {[
            ["Сохранено", s.savedPromos.length],
            ["Подписки", s.subscriptions.length],
            ["Друзья", friends.length + invited],
          ].map(([l, n]) => (
            <div key={l} className="rounded-[18px] bg-stone p-3">
              <div className="text-[24px] font-bold t-num">{n}</div>
              <div className="text-[12.5px] text-ink-3">{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Приглашение */}
      <div className="mt-6 px-4">
        {/* Металлическая карта-приглашение, как Revolut Metal: шлифовка, зерно и бегущий блик */}
        <div className="metal grain relative overflow-hidden rounded-[26px] p-5 text-ink shadow-[0_0_0_1px_rgb(17_18_20/0.06),0_24px_44px_-22px_rgb(17_18_20/0.5)]">
          <motion.div
            className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/70 to-transparent"
            initial={{ x: "-120%" }}
            animate={{ x: "320%" }}
            transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 3.2, ease: [0.22, 1, 0.36, 1] }}
          />
          <div className="relative">
            <div className="flex items-start justify-between">
              <div className="t-micro !text-ink-2">Приглашение</div>
              <div className="font-mono text-[11px] tracking-[0.2em] text-ink-2">HOSTESS · METAL</div>
            </div>
            <h2 className="t-editorial mt-6">Позовите трёх друзей</h2>
            <p className="mt-2 text-[14px] text-ink-2">и откройте секретные акции — их видят только те, кто пришёл по приглашению</p>
            <div className="mt-4 flex gap-1.5">
              {Array.from({ length: GOAL }, (_, i) => (
                <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
                  <motion.div className="h-full bg-ink" initial={false} animate={{ width: i < invited ? "100%" : "0%" }} transition={spring.gentle} />
                </div>
              ))}
            </div>
            <div className="mt-1.5 text-[12px] text-ink-2 t-num">
              {Math.min(invited, GOAL)} из {GOAL}
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={() => invite()} className="press flex h-12 flex-1 items-center justify-center gap-2 rounded-[16px] bg-ink text-[15px] font-semibold text-white">
                <Send className="size-[18px]" /> Пригласить
              </button>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    toast({ title: "Код скопирован", body: CODE });
                  } catch {
                    toast({ title: CODE });
                  }
                }}
                className="press flex h-12 items-center gap-2 rounded-[16px] bg-white/60 px-4 font-mono text-[14px] font-semibold tracking-wider"
              >
                {CODE} <Copy className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Друзья */}
      <div className="mt-8 px-4">
        <h2 className="t-title">Друзья</h2>
        <div className="mt-3 space-y-2">
          {friends.map((f) => {
            const last = promoById[f.savedPromoIds[0]];
            return (
              <div key={f.id} className="flex items-center gap-3">
                <img src={sized(f.avatar, 96, 96)} className="size-12 rounded-full object-cover" alt="" />
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-semibold">{f.name}</div>
                  <div className="truncate text-[12.5px] text-ink-3">
                    сохранил(а) «{last.title}» · {venueById[last.venueId].name}
                  </div>
                </div>
                <button onClick={(e) => open.promo(last, e.currentTarget)} className="press shrink-0 overflow-hidden rounded-[12px]">
                  <Img src={last.photo} w={100} h={100} className="size-11 object-cover" />
                </button>
              </div>
            );
          })}
        </div>
        <div className="mt-6 text-[13px] font-semibold text-ink-3">Могут быть знакомы</div>
        <div className="mt-2 space-y-1">
          {CONTACTS.map((n) => {
            const done = s.invited.includes(n);
            return (
              <div key={n} className="flex items-center gap-3 py-1.5">
                <span className="grid size-10 place-items-center rounded-full bg-stone text-[15px] font-semibold text-ink-2">{n[0]}</span>
                <span className="flex-1 text-[15px]">{n}</span>
                <button
                  disabled={done}
                  onClick={() => invite(n)}
                  className={cx("press flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold", done ? "bg-live-soft text-live" : "bg-ink text-white")}
                >
                  {done ? "Приглашён" : (<><UserPlus className="size-4" /> Позвать</>)}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Настройки */}
      <div className="mt-8 space-y-2 px-4">
        <Row
          icon={<Bell className="size-5" />}
          title="Уведомления об акциях"
          sub={perm === "granted" ? "Включены" : perm === "denied" ? "Запрещены в настройках браузера" : perm === "unsupported" ? "На iPhone — после «На экран Домой»" : "Нажмите, чтобы включить"}
          onClick={async () => setPerm((await askNotificationPermission()) as NotificationPermission)}
        />
        <Row icon={<Download className="size-5" />} title="Установить как приложение" sub="Поделиться → «На экран Домой» (iPhone) или меню → «Установить» (Android)" />
        <Row icon={<BarChart3 className="size-5" />} title="Для заведений" sub="Статистика: просмотры, переходы, время на странице" onClick={() => navigate("/business")} />
      </div>
      <p className="mt-6 px-4 text-center text-[12px] text-ink-3">Демо-версия · данные заведений и акций вымышлены</p>
    </div>
  );
}

function Row({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="press flex w-full items-center gap-3 rounded-[18px] bg-stone/70 p-3 text-left">
      <span className="grid size-10 place-items-center rounded-[12px] bg-white">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-[12.5px] leading-snug text-ink-3">{sub}</span>
      </span>
      {onClick && <ChevronRight className="size-5 text-ink-3" />}
    </button>
  );
}
