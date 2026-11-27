import { useTranslations } from "next-intl";
import Marquee from "@/components/ui/marquee";
import TechnologyIcon from "@/components/technology-icon";

/** Two rows of technologies scrolling in opposite directions. */
export default function TechMarquee({
  technologies,
}: {
  technologies: string[];
}) {
  const t = useTranslations("UI");
  const half = Math.ceil(technologies.length / 2);
  const rows = [technologies.slice(0, half), technologies.slice(half)];
  return (
    <section aria-labelledby="stack-title" className="fx-stack">
      <h2 id="stack-title" className="section-kicker">
        {t("stackTitle")}
      </h2>
      {rows.map((row, index) => (
        <Marquee
          key={index}
          reverse={index === 1}
          duration={`${row.length * 3}s`}
        >
          {row.map((technology) => (
            <span key={technology} className="fx-tech-pill">
              <TechnologyIcon technology={technology} />
              {technology}
            </span>
          ))}
        </Marquee>
      ))}
    </section>
  );
}
