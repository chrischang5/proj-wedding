import type { StaticImageData } from "next/image";
import proposal from "../proposal-garden.jpg";

export type Moment = {
  dateTime: string;
  date: string;
  title: string;
  caption: string;
  photo?: { src: StaticImageData; alt: string; credit?: string };
};

export const moments: Moment[] = [
  {
    dateTime: "2019",
    date: "2019",
    title: "How we met",
    caption: "Placeholder: where you met, and one thing you both remember.",
  },
  {
    dateTime: "2019",
    date: "2019",
    title: "Our first date",
    caption: "Placeholder: a line or two about your first date.",
  },
  {
    dateTime: "2021",
    date: "2021",
    title: "Our first trip together",
    caption: "Placeholder: where you went and what happened there.",
  },
  {
    dateTime: "2026",
    date: "2026",
    title: "The proposal",
    caption: "Placeholder: a line or two about the proposal.",
    photo: {
      src: proposal,
      alt: "Chris and Erin kissing in a hillside garden of evergreens, rocks and autumn shrubs",
      credit: "Photo © 2026 Ryan Funk Photography",
    },
  },
];
