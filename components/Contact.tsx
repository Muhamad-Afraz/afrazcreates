import Reveal from "./ui/Reveal";
import TiltCard from "./ui/TiltCard";
import SectionHeading from "./ui/SectionHeading";
import SectionReveal from "./ui/SectionReveal";
import { ArrowUpRightIcon, GithubIcon, InstagramIcon, MailIcon } from "./icons";
import { site } from "@/data/site";

export default function Contact() {
  const channels = [
    {
      href: `mailto:${site.socials.email}`,
      title: "Email",
      value: site.socials.email,
      Icon: MailIcon,
      hover: "hover:border-primary/50",
      glow: "info-card-glow",
    },
    {
      href: site.socials.instagram,
      title: "Instagram",
      value: `@${site.socials.instagram.split("/").filter(Boolean).pop()}`,
      Icon: InstagramIcon,
      hover: "hover:border-secondary/50",
      glow: "info-card-glow info-card-glow-secondary",
    },
    {
      href: site.socials.github,
      title: "GitHub",
      value: `@${site.socials.github.split("/").filter(Boolean).pop()}`,
      Icon: GithubIcon,
      hover: "hover:border-primary/50",
      glow: "info-card-glow",
    },
  ];

  return (
    <section id="contact" className="mx-auto max-w-6xl px-6 py-10 sm:py-16">
      <SectionReveal variant="slide-up">
        <SectionHeading
          index="06"
          label="Say hello"
          title="Get in"
          highlight="Touch"
          compact
        />

        <Reveal>
          <p className="mx-auto max-w-md text-center text-sm leading-relaxed text-slate-400 sm:max-w-2xl sm:text-lg">
            Have a project in mind, a question, or just want to say hi? My inbox is always
            open — I usually reply within a day.
          </p>
        </Reveal>

        <div className="mx-auto mt-5 grid max-w-3xl gap-3.5 sm:mt-8 sm:grid-cols-3 sm:gap-6">
          {channels.map((channel, i) => (
            <Reveal key={channel.title} delay={i * 0.12}>
              <a
                href={channel.href}
                target={channel.href.startsWith("mailto") ? undefined : "_blank"}
                rel={channel.href.startsWith("mailto") ? undefined : "noreferrer"}
                data-cursor-label="OPEN"
                className="block h-full"
              >
                <TiltCard
                  className={`card flex h-full flex-col items-center rounded-2xl p-5 text-center sm:p-7 ${channel.hover} ${channel.glow}`}
                >
                  <span className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 text-primary transition-transform duration-300 group-hover:scale-110 sm:mb-5 sm:h-14 sm:w-14 sm:rounded-2xl">
                    <channel.Icon className="h-5 w-5 sm:h-7 sm:w-7" />
                  </span>
                  <h3 className="text-base font-semibold text-white sm:text-lg">
                    {channel.title}
                  </h3>
                  <p className="mt-1.5 break-all font-mono text-xs text-slate-400 sm:mt-2 sm:text-sm">
                    {channel.value}
                  </p>
                  <span className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-primary opacity-80 transition-opacity duration-300 group-hover:opacity-100 sm:mt-6 sm:text-sm">
                    Let&apos;s talk
                    <ArrowUpRightIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </span>
                </TiltCard>
              </a>
            </Reveal>
          ))}
        </div>
      </SectionReveal>
    </section>
  );
}
