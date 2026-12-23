import { motion } from "motion/react";
import { Briefcase, Heart, MapPinned, Moon, Tag, Users, type LucideIcon } from "lucide-react";
import { haptic } from "@/lib/utils";
import { AiMark, ICON_STROKE } from "./ui";

export type AiSkill = { id: string; label: string; Icon: LucideIcon };

/** Что умеет Hostess AI для гостя: кнопка отправляет готовый запрос. */
export const GUEST_SKILLS: (AiSkill & { query: string })[] = [
  {
    id: "date",
    label: "Подобрать место для свидания",
    Icon: Heart,
    query: "Свидание на двоих, бюджет 15 тыс, где красиво?",
  },
  { id: "deals", label: "Найти выгодный ужин рядом", Icon: Tag, query: "Где недорого поужинать рядом сейчас?" },
  { id: "friends", label: "Выбрать место на компанию", Icon: Users, query: "Компанией из 6 недорого поесть мяса" },
  { id: "lunch", label: "Найти тихий бизнес-ланч", Icon: Briefcase, query: "Тихий бизнес-ланч рядом" },
  {
    id: "route",
    label: "Собрать маршрут на вечер",
    Icon: MapPinned,
    query: "Вечер с друзьями: ужин и коктейли с видом на город",
  },
  { id: "night", label: "Подсказать, куда пойти ночью", Icon: Moon, query: "Куда пойти после полуночи?" },
];

/** Приветствие ассистента: кто он, что умеет, и умения сразу кнопками. */
export function AiWelcome<S extends AiSkill>({
  skills,
  onPick,
  note,
}: {
  skills: S[];
  onPick: (s: S) => void;
  note?: string;
}) {
  return (
    <div className="pb-4 pt-5">
      <span className="grid size-14 place-items-center rounded-full bg-ink shadow-[0_12px_28px_-10px_rgb(18_19_22/0.6)]">
        <AiMark size={27} tone="dark" />
      </span>
      <h2 className="t-display mt-4">
        Привет!
        <br />Я Hostess AI
      </h2>
      {note && <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{note}</p>}
      <p className="mt-4 text-[14px] font-semibold text-ink-2">Я могу:</p>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        {skills.map((s, i) => (
          <motion.button
            key={s.id}
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + i * 0.035, duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => {
              haptic(6);
              onPick(s);
            }}
            className="press flex min-h-[92px] flex-col last:odd:col-span-2 justify-between gap-3 rounded-[20px] bg-paper p-3.5 text-left"
          >
            <s.Icon className="size-5 text-[#800020]" strokeWidth={ICON_STROKE} />
            <span className="text-[13.5px] font-semibold leading-tight tracking-[-0.01em] text-ink">{s.label}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
