import Reveal from "./Reveal";
import ScrambleText from "./ScrambleText";

type SectionHeadingProps = {
  index: string;
  label: string;
  title: string;
  highlight: string;
  compact?: boolean;
};

export default function SectionHeading({
  index,
  label,
  title,
  highlight,
  compact = false,
}: SectionHeadingProps) {
  return (
    <Reveal className={compact ? "mb-5 sm:mb-10" : "mb-8 sm:mb-10"}>
      <p
        className={`font-mono uppercase tracking-[0.3em] text-primary ${
          compact ? "mb-1.5 text-xs sm:mb-2 sm:text-sm" : "mb-2 text-sm"
        }`}
      >
        <span className="text-secondary">{index}.</span> {label}
      </p>
      <h2
        className={`font-extrabold ${compact ? "text-2xl sm:text-4xl" : "text-3xl sm:text-4xl"}`}
      >
        <ScrambleText text={title} />{" "}
        <span className="gradient-text">
          <ScrambleText text={highlight} />
        </span>
      </h2>
    </Reveal>
  );
}
