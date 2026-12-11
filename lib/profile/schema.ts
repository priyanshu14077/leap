import { z } from "zod";

/** The confirmed profile is the only source of facts about the user anywhere in the app. */
export const ProfileSchema = z.object({
  name: z.string(),
  location: z.string(),
  email: z.string().nullable(),
  links: z.array(z.string()),
  summary: z.string().nullable(),
  experience: z.array(
    z.object({
      company: z.string(),
      role: z.string(),
      start: z.string(),
      end: z.string().nullable(),
      location: z.string().nullable(),
      bullets: z.array(z.string()),
    }),
  ),
  projects: z.array(
    z.object({ name: z.string(), stack: z.array(z.string()), url: z.string().nullable(), bullets: z.array(z.string()) }),
  ),
  education: z.array(
    z.object({ institution: z.string(), degree: z.string(), end: z.string().nullable(), grade: z.string().nullable() }),
  ),
  skills: z.array(z.object({ category: z.string(), items: z.array(z.string()) })),
  certifications: z.array(z.string()),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const LEVELS = ["intern", "entry", "mid", "senior"] as const;
export type Level = (typeof LEVELS)[number];

export const TargetsSchema = z.object({
  roles: z
    .array(z.object({ name: z.string().trim().min(1, "Name the role"), description: z.string().trim() }))
    .min(1, "Add at least one target role")
    .max(4, "Up to four target roles"),
  level: z.enum(LEVELS),
  locations: z.array(z.string().trim().min(1)),
  relocate: z.boolean(),
  workAuthorization: z.array(z.string().trim().min(1)),
  compensation: z.object({
    currency: z.string().trim().length(3, "Use a 3-letter currency code"),
    floor: z.number().int().nonnegative().nullable(),
    target: z.number().int().nonnegative().nullable(),
  }),
  dealBreakers: z.array(z.string().trim().min(1)),
});
export type Targets = z.infer<typeof TargetsSchema>;

export const EMPTY_PROFILE: Profile = {
  name: "",
  location: "",
  email: null,
  links: [],
  summary: null,
  experience: [],
  projects: [],
  education: [],
  skills: [],
  certifications: [],
};

export const DEFAULT_TARGETS: Targets = {
  roles: [{ name: "", description: "" }],
  level: "entry",
  locations: [],
  relocate: false,
  workAuthorization: [],
  compensation: { currency: "USD", floor: null, target: null },
  dealBreakers: [],
};
