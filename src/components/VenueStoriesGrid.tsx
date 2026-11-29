import { Heart, MapPin } from "lucide-react";
import { useState } from "react";
import { venueStories } from "@/data/experiences";
import { friends } from "@/data/meta";
import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { sized } from "@/data/images";
import { cx, haptic } from "@/lib/utils";
import { Img, useOpen } from "./ui";

/**
 * 2-колоночная живая фото-лента сторис друзей с кликабельными тегами мест (мост с Hostess Elite Social).
 */
export function VenueStoriesGrid({ title = "Сейчас в городе", subtitle = "Живые кадры друзей с геотегами мест" }: { title?: string; subtitle?: string }) {
  const open = useOpen();
  const [liked, setLiked] = useState<string[]>([]);

  return (
    <section className="mb-7 px-4">
      <div className="mb-3 flex items-end justify-between">
        <div>
          <div className="t-micro">Друзья · Live</div>
          <h2 className="t-title mt-0.5">{title}</h2>
          <p className="t-caption mt-0.5">{subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {venueStories.map((st, idx) => {
          const f = friends.find((x) => x.id === st.friendId)!;
          const v = venueById[st.venueId];
          const promo = st.promoId ? promoById[st.promoId] : null;
          const isLiked = liked.includes(st.id);

          return (
            <div
              key={st.id}
              role="button"
              tabIndex={0}
              onClick={() => (promo ? open.promo(promo) : open.venue(v))}
              onKeyDown={(e) => e.key === "Enter" && (promo ? open.promo(promo) : open.venue(v))}
              className="press relative overflow-hidden rounded-[22px] bg-ink text-left text-white shadow-[var(--shadow-soft)]"
            >
              <div className={cx("relative w-full", idx % 2 === 0 ? "aspect-[3/4.1]" : "aspect-[3/3.8]")}>
                <Img src={st.photo} w={420} h={560} className="size-full object-cover" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/82 via-black/15 to-black/32" />

                {/* Автор сторис */}
                <div className="absolute inset-x-2.5 top-2.5 flex items-center gap-1.5">
                  <img
                    src={sized(f.avatar, 56, 56)}
                    className="size-6 rounded-full border border-white/80 object-cover"
                    alt={f.name}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11.5px] font-semibold leading-tight text-white">{f.name}</div>
                    <div className="text-[10px] leading-tight text-white/65">{st.ago}</div>
                  </div>
                  <button
                    type="button"
                    aria-label="Нравится"
                    onClick={(e) => {
                      e.stopPropagation();
                      haptic(6);
                      setLiked((arr) => (arr.includes(st.id) ? arr.filter((x) => x !== st.id) : [...arr, st.id]));
                    }}
                    className="frost-dark grid size-7 place-items-center rounded-full text-white"
                  >
                    <Heart className={cx("size-3.5", isLiked && "fill-[#f43f5e] text-[#f43f5e]")} />
                  </button>
                </div>

                {/* Низ: подпись и кликабельный геотег места */}
                <div className="absolute inset-x-2.5 bottom-2.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      open.venue(v);
                    }}
                    className="frost-dark mb-1.5 inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-[#e5b95c]"
                  >
                    <MapPin className="size-2.5 shrink-0" />
                    <span className="truncate">{v.name}</span>
                  </button>
                  <p className="line-clamp-2 text-[12px] leading-snug text-white/90">{st.caption}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
