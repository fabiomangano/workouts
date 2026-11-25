import type { CatalogMigration } from "../types";

export const v1 = { version: 1, add: [
  // ========================================
  // STRENGTH — CHEST
  // ========================================
  {
    id: "builtin-bench-press",
    name: "Panca piana bilanciere",
    type: "strength",
    muscleGroup: "chest",
    equipment: "barbell",
  },
  {
    id: "builtin-incline-bench-press",
    name: "Panca inclinata bilanciere",
    type: "strength",
    muscleGroup: "chest",
    equipment: "barbell",
  },
  {
    id: "builtin-dumbbell-bench-press",
    name: "Panca piana manubri",
    type: "strength",
    muscleGroup: "chest",
    equipment: "dumbbell",
  },
  {
    id: "builtin-incline-dumbbell-press",
    name: "Panca inclinata manubri",
    type: "strength",
    muscleGroup: "chest",
    equipment: "dumbbell",
  },
  {
    id: "builtin-chest-fly",
    name: "Croci con manubri",
    type: "strength",
    muscleGroup: "chest",
    equipment: "dumbbell",
  },
  {
    id: "builtin-cable-fly",
    name: "Croci ai cavi",
    type: "strength",
    muscleGroup: "chest",
    equipment: "cable",
  },
  {
    id: "builtin-chest-press",
    name: "Chest press",
    type: "strength",
    muscleGroup: "chest",
    equipment: "machine",
  },
  {
    id: "builtin-push-up",
    name: "Piegamenti sulle braccia",
    type: "strength",
    muscleGroup: "chest",
    equipment: "bodyweight",
  },

  // ========================================
  // STRENGTH — BACK
  // ========================================
  {
    id: "builtin-pull-up",
    name: "Trazioni alla sbarra",
    type: "strength",
    muscleGroup: "back",
    equipment: "bodyweight",
  },
  {
    id: "builtin-lat-pulldown",
    name: "Lat machine",
    type: "strength",
    muscleGroup: "back",
    equipment: "machine",
  },
  {
    id: "builtin-neutral-lat-pulldown",
    name: "Lat machine presa neutra",
    type: "strength",
    muscleGroup: "back",
    equipment: "machine",
  },
  {
    id: "builtin-barbell-row",
    name: "Rematore bilanciere",
    type: "strength",
    muscleGroup: "back",
    equipment: "barbell",
  },
  {
    id: "builtin-dumbbell-row",
    name: "Rematore manubrio",
    type: "strength",
    muscleGroup: "back",
    equipment: "dumbbell",
  },
  {
    id: "builtin-seated-cable-row",
    name: "Rematore al cavo",
    type: "strength",
    muscleGroup: "back",
    equipment: "cable",
  },
  {
    id: "builtin-chest-supported-row",
    name: "Rematore con supporto al petto",
    type: "strength",
    muscleGroup: "back",
    equipment: "machine",
  },
  {
    id: "builtin-straight-arm-pulldown",
    name: "Pulldown braccia tese",
    type: "strength",
    muscleGroup: "back",
    equipment: "cable",
  },

  // ========================================
  // STRENGTH — SHOULDERS
  // ========================================
  {
    id: "builtin-overhead-press",
    name: "Military press",
    type: "strength",
    muscleGroup: "shoulders",
    equipment: "barbell",
  },
  {
    id: "builtin-dumbbell-shoulder-press",
    name: "Shoulder press manubri",
    type: "strength",
    muscleGroup: "shoulders",
    equipment: "dumbbell",
  },
  {
    id: "builtin-lateral-raise",
    name: "Alzate laterali",
    type: "strength",
    muscleGroup: "shoulders",
    equipment: "dumbbell",
  },
  {
    id: "builtin-cable-lateral-raise",
    name: "Alzate laterali ai cavi",
    type: "strength",
    muscleGroup: "shoulders",
    equipment: "cable",
  },
  {
    id: "builtin-front-raise",
    name: "Alzate frontali",
    type: "strength",
    muscleGroup: "shoulders",
    equipment: "dumbbell",
  },
  {
    id: "builtin-reverse-fly",
    name: "Croci inverse",
    type: "strength",
    muscleGroup: "shoulders",
    equipment: "dumbbell",
  },
  {
    id: "builtin-face-pull",
    name: "Face pull",
    type: "strength",
    muscleGroup: "shoulders",
    equipment: "cable",
  },

  // ========================================
  // STRENGTH — BICEPS
  // ========================================
  {
    id: "builtin-barbell-curl",
    name: "Curl bilanciere",
    type: "strength",
    muscleGroup: "biceps",
    equipment: "barbell",
  },
  {
    id: "builtin-dumbbell-curl",
    name: "Curl manubri",
    type: "strength",
    muscleGroup: "biceps",
    equipment: "dumbbell",
  },
  {
    id: "builtin-hammer-curl",
    name: "Hammer curl",
    type: "strength",
    muscleGroup: "biceps",
    equipment: "dumbbell",
  },
  {
    id: "builtin-incline-curl",
    name: "Curl su panca inclinata",
    type: "strength",
    muscleGroup: "biceps",
    equipment: "dumbbell",
  },
  {
    id: "builtin-cable-curl",
    name: "Curl ai cavi",
    type: "strength",
    muscleGroup: "biceps",
    equipment: "cable",
  },

  // ========================================
  // STRENGTH — TRICEPS
  // ========================================
  {
    id: "builtin-triceps-pushdown",
    name: "Pushdown tricipiti",
    type: "strength",
    muscleGroup: "triceps",
    equipment: "cable",
  },
  {
    id: "builtin-overhead-triceps-extension",
    name: "Estensioni tricipiti sopra la testa",
    type: "strength",
    muscleGroup: "triceps",
    equipment: "dumbbell",
  },
  {
    id: "builtin-skull-crusher",
    name: "French press",
    type: "strength",
    muscleGroup: "triceps",
    equipment: "barbell",
  },
  {
    id: "builtin-triceps-dip",
    name: "Dip alle parallele",
    type: "strength",
    muscleGroup: "triceps",
    equipment: "bodyweight",
  },

  // ========================================
  // STRENGTH — QUADRICEPS
  // ========================================
  {
    id: "builtin-squat",
    name: "Squat bilanciere",
    type: "strength",
    muscleGroup: "quadriceps",
    equipment: "barbell",
  },
  {
    id: "builtin-goblet-squat",
    name: "Goblet squat",
    type: "strength",
    muscleGroup: "quadriceps",
    equipment: "dumbbell",
  },
  {
    id: "builtin-leg-press",
    name: "Leg press",
    type: "strength",
    muscleGroup: "quadriceps",
    equipment: "machine",
  },
  {
    id: "builtin-leg-extension",
    name: "Leg extension",
    type: "strength",
    muscleGroup: "quadriceps",
    equipment: "machine",
  },
  {
    id: "builtin-bulgarian-split-squat",
    name: "Squat bulgaro",
    type: "strength",
    muscleGroup: "quadriceps",
    equipment: "dumbbell",
  },
  {
    id: "builtin-lunge",
    name: "Affondi",
    type: "strength",
    muscleGroup: "quadriceps",
    equipment: "dumbbell",
  },
  {
    id: "builtin-step-up",
    name: "Step-up",
    type: "strength",
    muscleGroup: "quadriceps",
    equipment: "dumbbell",
  },

  // ========================================
  // STRENGTH — HAMSTRINGS
  // ========================================
  {
    id: "builtin-romanian-deadlift",
    name: "Stacco rumeno",
    type: "strength",
    muscleGroup: "hamstrings",
    equipment: "barbell",
  },
  {
    id: "builtin-dumbbell-rdl",
    name: "Stacco rumeno manubri",
    type: "strength",
    muscleGroup: "hamstrings",
    equipment: "dumbbell",
  },
  {
    id: "builtin-lying-leg-curl",
    name: "Leg curl sdraiato",
    type: "strength",
    muscleGroup: "hamstrings",
    equipment: "machine",
  },
  {
    id: "builtin-seated-leg-curl",
    name: "Leg curl seduto",
    type: "strength",
    muscleGroup: "hamstrings",
    equipment: "machine",
  },

  // ========================================
  // STRENGTH — GLUTES
  // ========================================
  {
    id: "builtin-hip-thrust",
    name: "Hip thrust",
    type: "strength",
    muscleGroup: "glutes",
    equipment: "barbell",
  },
  {
    id: "builtin-glute-bridge",
    name: "Glute bridge",
    type: "strength",
    muscleGroup: "glutes",
    equipment: "bodyweight",
  },
  {
    id: "builtin-cable-kickback",
    name: "Kickback al cavo",
    type: "strength",
    muscleGroup: "glutes",
    equipment: "cable",
  },
  {
    id: "builtin-hip-abduction",
    name: "Macchina abduttori",
    type: "strength",
    muscleGroup: "glutes",
    equipment: "machine",
  },

  // ========================================
  // STRENGTH — CALVES
  // ========================================
  {
    id: "builtin-standing-calf-raise",
    name: "Calf raise in piedi",
    type: "strength",
    muscleGroup: "calves",
    equipment: "machine",
  },
  {
    id: "builtin-seated-calf-raise",
    name: "Calf raise da seduto",
    type: "strength",
    muscleGroup: "calves",
    equipment: "machine",
  },

  // ========================================
  // STRENGTH — CORE
  // ========================================
  {
    id: "builtin-plank",
    name: "Plank",
    type: "strength",
    muscleGroup: "core",
    equipment: "bodyweight",
  },
  {
    id: "builtin-side-plank",
    name: "Plank laterale",
    type: "strength",
    muscleGroup: "core",
    equipment: "bodyweight",
  },
  {
    id: "builtin-dead-bug",
    name: "Dead bug",
    type: "strength",
    muscleGroup: "core",
    equipment: "bodyweight",
  },
  {
    id: "builtin-bird-dog",
    name: "Bird dog",
    type: "strength",
    muscleGroup: "core",
    equipment: "bodyweight",
  },
  {
    id: "builtin-pallof-press",
    name: "Pallof press",
    type: "strength",
    muscleGroup: "core",
    equipment: "cable",
  },
  {
    id: "builtin-crunch",
    name: "Crunch",
    type: "strength",
    muscleGroup: "core",
    equipment: "bodyweight",
  },
  {
    id: "builtin-hanging-knee-raise",
    name: "Sollevamento ginocchia alla sbarra",
    type: "strength",
    muscleGroup: "core",
    equipment: "bodyweight",
  },

  // ========================================
  // MOBILITY
  // ========================================
  {
    id: "builtin-wall-slides",
    name: "Wall slides",
    type: "mobility",
    muscleGroup: "shoulders",
    equipment: "bodyweight",
  },
  {
    id: "builtin-cat-cow",
    name: "Gatto-mucca",
    type: "mobility",
    muscleGroup: "back",
    equipment: "bodyweight",
  },
  {
    id: "builtin-thoracic-rotation",
    name: "Rotazioni toraciche",
    type: "mobility",
    muscleGroup: "back",
    equipment: "bodyweight",
  },
  {
    id: "builtin-thoracic-extension",
    name: "Estensioni toraciche",
    type: "mobility",
    muscleGroup: "back",
    equipment: "foam_roller",
  },
  {
    id: "builtin-chin-tuck",
    name: "Chin tuck",
    type: "mobility",
    muscleGroup: "neck",
    equipment: "bodyweight",
  },
  {
    id: "builtin-shoulder-circles",
    name: "Circonduzioni delle spalle",
    type: "mobility",
    muscleGroup: "shoulders",
    equipment: "bodyweight",
  },
  {
    id: "builtin-hip-circles",
    name: "Circonduzioni delle anche",
    type: "mobility",
    muscleGroup: "hips",
    equipment: "bodyweight",
  },
  {
    id: "builtin-90-90-hip",
    name: "Mobilità anche 90/90",
    type: "mobility",
    muscleGroup: "hips",
    equipment: "bodyweight",
  },
  {
    id: "builtin-deep-squat-hold",
    name: "Tenuta in squat profondo",
    type: "mobility",
    muscleGroup: "hips",
    equipment: "bodyweight",
  },
  {
    id: "builtin-ankle-mobility",
    name: "Mobilità caviglia al muro",
    type: "mobility",
    muscleGroup: "calves",
    equipment: "bodyweight",
  },
  {
    id: "builtin-scapular-pushup",
    name: "Piegamenti scapolari",
    type: "mobility",
    muscleGroup: "shoulders",
    equipment: "bodyweight",
  },
  {
    id: "builtin-pelvic-tilt",
    name: "Retroversione e antiversione del bacino",
    type: "mobility",
    muscleGroup: "core",
    equipment: "bodyweight",
  },

  // ========================================
  // STRETCHING
  // ========================================
  {
    id: "builtin-chest-stretch",
    name: "Stretching pettorale",
    type: "stretching",
    muscleGroup: "chest",
    equipment: "bodyweight",
  },
  {
    id: "builtin-hamstring-stretch",
    name: "Stretching femorali",
    type: "stretching",
    muscleGroup: "hamstrings",
    equipment: "bodyweight",
  },
  {
    id: "builtin-quadriceps-stretch",
    name: "Stretching quadricipiti",
    type: "stretching",
    muscleGroup: "quadriceps",
    equipment: "bodyweight",
  },
  {
    id: "builtin-hip-flexor-stretch",
    name: "Stretching flessori dell'anca",
    type: "stretching",
    muscleGroup: "hips",
    equipment: "bodyweight",
  },
  {
    id: "builtin-glute-stretch",
    name: "Stretching glutei",
    type: "stretching",
    muscleGroup: "glutes",
    equipment: "bodyweight",
  },
  {
    id: "builtin-piriformis-stretch",
    name: "Stretching piriforme",
    type: "stretching",
    muscleGroup: "glutes",
    equipment: "bodyweight",
  },
  {
    id: "builtin-calf-stretch",
    name: "Stretching polpacci",
    type: "stretching",
    muscleGroup: "calves",
    equipment: "bodyweight",
  },
  {
    id: "builtin-lat-stretch",
    name: "Stretching dorsali",
    type: "stretching",
    muscleGroup: "back",
    equipment: "bodyweight",
  },
  {
    id: "builtin-triceps-stretch",
    name: "Stretching tricipiti",
    type: "stretching",
    muscleGroup: "triceps",
    equipment: "bodyweight",
  },
  {
    id: "builtin-upper-trap-stretch",
    name: "Stretching trapezio superiore",
    type: "stretching",
    muscleGroup: "neck",
    equipment: "bodyweight",
  },
  {
    id: "builtin-child-pose",
    name: "Posizione del bambino",
    type: "stretching",
    muscleGroup: "back",
    equipment: "bodyweight",
  },
  {
    id: "builtin-cobra-stretch",
    name: "Stretching in posizione del cobra",
    type: "stretching",
    muscleGroup: "core",
    equipment: "bodyweight",
  },

  // ========================================
  // STRETCHING — VARIANTS
  // ========================================
  {
    id: "builtin-chest-doorway-stretch",
    name: "Stretching pettorale alla porta",
    type: "stretching",
    muscleGroup: "chest",
    equipment: "bodyweight",
  },
  {
    id: "builtin-chest-wall-stretch",
    name: "Stretching pettorale al muro",
    type: "stretching",
    muscleGroup: "chest",
    equipment: "bodyweight",
  },
  {
    id: "builtin-chest-foam-roller-stretch",
    name: "Stretching pettorale su foam roller",
    type: "stretching",
    muscleGroup: "chest",
    equipment: "foam_roller",
  },
  {
    id: "builtin-chest-corner-stretch",
    name: "Stretching pettorale all’angolo",
    type: "stretching",
    muscleGroup: "chest",
    equipment: "bodyweight",
  },
  {
    id: "builtin-standing-hamstring-stretch",
    name: "Stretching femorali in piedi",
    type: "stretching",
    muscleGroup: "hamstrings",
    equipment: "bodyweight",
  },
  {
    id: "builtin-supine-hamstring-stretch",
    name: "Stretching femorali da supino",
    type: "stretching",
    muscleGroup: "hamstrings",
    equipment: "bodyweight",
  },
  {
    id: "builtin-seated-hamstring-stretch",
    name: "Stretching femorali da seduto",
    type: "stretching",
    muscleGroup: "hamstrings",
    equipment: "bodyweight",
  },
  {
    id: "builtin-standing-quadriceps-stretch",
    name: "Stretching quadricipiti in piedi",
    type: "stretching",
    muscleGroup: "quadriceps",
    equipment: "bodyweight",
  },
  {
    id: "builtin-side-lying-quadriceps-stretch",
    name: "Stretching quadricipiti sul fianco",
    type: "stretching",
    muscleGroup: "quadriceps",
    equipment: "bodyweight",
  },
  {
    id: "builtin-half-kneeling-hip-flexor-stretch",
    name: "Stretching flessori dell’anca in affondo",
    type: "stretching",
    muscleGroup: "hips",
    equipment: "bodyweight",
  },
  {
    id: "builtin-couch-stretch",
    name: "Couch stretch",
    type: "stretching",
    muscleGroup: "hips",
    equipment: "bodyweight",
  },
  {
    id: "builtin-figure-four-glute-stretch",
    name: "Stretching glutei a figura quattro",
    type: "stretching",
    muscleGroup: "glutes",
    equipment: "bodyweight",
  },
  {
    id: "builtin-seated-glute-stretch",
    name: "Stretching glutei da seduto",
    type: "stretching",
    muscleGroup: "glutes",
    equipment: "bodyweight",
  },
  {
    id: "builtin-standing-calf-wall-stretch",
    name: "Stretching polpacci al muro",
    type: "stretching",
    muscleGroup: "calves",
    equipment: "bodyweight",
  },
  {
    id: "builtin-bent-knee-calf-stretch",
    name: "Stretching soleo al muro",
    type: "stretching",
    muscleGroup: "calves",
    equipment: "bodyweight",
  },
  {
    id: "builtin-kneeling-lat-stretch",
    name: "Stretching dorsali in ginocchio",
    type: "stretching",
    muscleGroup: "back",
    equipment: "bodyweight",
  },
  {
    id: "builtin-standing-lat-wall-stretch",
    name: "Stretching dorsali al muro",
    type: "stretching",
    muscleGroup: "back",
    equipment: "bodyweight",
  },
  {
    id: "builtin-overhead-triceps-stretch",
    name: "Stretching tricipiti sopra la testa",
    type: "stretching",
    muscleGroup: "triceps",
    equipment: "bodyweight",
  },
  {
    id: "builtin-levator-scapulae-stretch",
    name: "Stretching elevatore della scapola",
    type: "stretching",
    muscleGroup: "neck",
    equipment: "bodyweight",
  },
] } satisfies CatalogMigration;
