import type { CatalogMigration } from "../types";

export const v2 = {
  version: 2,
  update: [
    {
      id: "builtin-bench-press",
      changes: {
        secondaryMuscles: ["triceps","shoulders"],
        description: "Esercizio di forza per i pettorali. Sdraiati con piedi stabili e scapole addotte. Abbassa il bilanciere al petto con controllo. Spingi verso l’alto.",
        instructions: ["Sdraiati con piedi stabili e scapole addotte","Abbassa il bilanciere al petto con controllo","Spingi verso l’alto"],
        commonMistakes: ["Rimbalzare sul petto","Sollevare i glutei"],
        aliases: ["Barbell bench press"],
      },
    },
    {
      id: "builtin-incline-bench-press",
      changes: {
        secondaryMuscles: ["shoulders","triceps"],
        description: "Esercizio di forza per i pettorali. Regola la panca a inclinazione moderata. Abbassa il bilanciere verso il petto alto. Spingi mantenendo i piedi stabili.",
        instructions: ["Regola la panca a inclinazione moderata","Abbassa il bilanciere verso il petto alto","Spingi mantenendo i piedi stabili"],
        commonMistakes: ["Inclinare troppo la panca","Inarcare eccessivamente la schiena"],
        aliases: ["Incline barbell press"],
      },
    },
    {
      id: "builtin-dumbbell-bench-press",
      changes: {
        secondaryMuscles: ["triceps","shoulders"],
        description: "Esercizio di forza per i pettorali. Sdraiati con manubri ai lati del petto. Spingi verso l’alto. Scendi lentamente.",
        instructions: ["Sdraiati con manubri ai lati del petto","Spingi verso l’alto","Scendi lentamente"],
        commonMistakes: ["Urtare i manubri","Perdere stabilità delle spalle"],
        aliases: ["Dumbbell bench press"],
      },
    },
    {
      id: "builtin-incline-dumbbell-press",
      changes: {
        secondaryMuscles: ["shoulders","triceps"],
        description: "Esercizio di forza per i pettorali. Regola la panca inclinata. Porta i manubri ai lati del petto. Spingi e ritorna lentamente.",
        instructions: ["Regola la panca inclinata","Porta i manubri ai lati del petto","Spingi e ritorna lentamente"],
        commonMistakes: ["Allargare troppo i gomiti","Inarcare la schiena"],
        aliases: ["Incline dumbbell press"],
      },
    },
    {
      id: "builtin-chest-fly",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di forza per i pettorali. Sdraiati con manubri sopra il petto. Apri le braccia con gomiti leggermente flessi. Richiudi ad arco.",
        instructions: ["Sdraiati con manubri sopra il petto","Apri le braccia con gomiti leggermente flessi","Richiudi ad arco"],
        commonMistakes: ["Scendere oltre la mobilità disponibile","Cambiare continuamente la flessione dei gomiti"],
        aliases: ["Dumbbell fly"],
      },
    },
    {
      id: "builtin-cable-fly",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di forza per i pettorali. Afferra le maniglie con busto stabile. Avvicina le mani ad arco. Ritorna controllando i cavi.",
        instructions: ["Afferra le maniglie con busto stabile","Avvicina le mani ad arco","Ritorna controllando i cavi"],
        commonMistakes: ["Slanciare il busto","Trasformare il gesto in una spinta"],
        aliases: ["Cable crossover"],
      },
    },
    {
      id: "builtin-chest-press",
      changes: {
        secondaryMuscles: ["triceps","shoulders"],
        description: "Esercizio di forza per i pettorali. Regola il sedile con maniglie al petto. Spingi in avanti. Ritorna lentamente.",
        instructions: ["Regola il sedile con maniglie al petto","Spingi in avanti","Ritorna lentamente"],
        commonMistakes: ["Sollevare le spalle","Rimbalzare a fine corsa"],
        aliases: ["Machine chest press"],
      },
    },
    {
      id: "builtin-push-up",
      changes: {
        secondaryMuscles: ["triceps","shoulders","core"],
        description: "Esercizio di forza per i pettorali. Appoggia mani e punte dei piedi. Abbassa il corpo in blocco. Spingi mantenendo il tronco stabile.",
        instructions: ["Appoggia mani e punte dei piedi","Abbassa il corpo in blocco","Spingi mantenendo il tronco stabile"],
        commonMistakes: ["Lasciare cadere il bacino","Aprire eccessivamente i gomiti"],
        aliases: ["Push-up"],
      },
    },
    {
      id: "builtin-pull-up",
      changes: {
        secondaryMuscles: ["biceps","shoulders"],
        description: "Esercizio di forza per i muscoli del dorso. Afferra la sbarra. Tira i gomiti verso il basso sollevando il corpo. Scendi con controllo.",
        instructions: ["Afferra la sbarra","Tira i gomiti verso il basso sollevando il corpo","Scendi con controllo"],
        commonMistakes: ["Slanciarsi","Forzare il collo sopra la sbarra"],
        aliases: ["Pull-up"],
      },
    },
    {
      id: "builtin-lat-pulldown",
      changes: {
        secondaryMuscles: ["biceps","shoulders"],
        description: "Esercizio di forza per i muscoli del dorso. Blocca le cosce sotto i supporti. Tira la barra verso il petto. Estendi le braccia lentamente.",
        instructions: ["Blocca le cosce sotto i supporti","Tira la barra verso il petto","Estendi le braccia lentamente"],
        commonMistakes: ["Tirare dietro la nuca","Oscillare il busto"],
        aliases: ["Lat pulldown"],
      },
    },
    {
      id: "builtin-neutral-lat-pulldown",
      changes: {
        secondaryMuscles: ["biceps","shoulders"],
        description: "Esercizio di forza per i muscoli del dorso. Afferra la maniglia neutra. Porta i gomiti verso i fianchi. Rilascia lentamente.",
        instructions: ["Afferra la maniglia neutra","Porta i gomiti verso i fianchi","Rilascia lentamente"],
        commonMistakes: ["Slanciarsi all’indietro","Accorciare la corsa"],
        aliases: ["Neutral grip pulldown"],
      },
    },
    {
      id: "builtin-barbell-row",
      changes: {
        secondaryMuscles: ["biceps","shoulders","core"],
        description: "Esercizio di forza per i muscoli del dorso. Inclina il busto flettendo le anche. Tira il bilanciere verso l’addome. Abbassalo senza muovere il tronco.",
        instructions: ["Inclina il busto flettendo le anche","Tira il bilanciere verso l’addome","Abbassalo senza muovere il tronco"],
        commonMistakes: ["Arrotondare la schiena","Usare slancio"],
        aliases: ["Barbell row"],
      },
    },
    {
      id: "builtin-dumbbell-row",
      changes: {
        secondaryMuscles: ["biceps","shoulders"],
        description: "Esercizio di forza per i muscoli del dorso. Appoggia una mano su una panca. Tira il manubrio verso il fianco. Abbassalo lentamente.",
        instructions: ["Appoggia una mano su una panca","Tira il manubrio verso il fianco","Abbassalo lentamente"],
        commonMistakes: ["Ruotare il busto","Sollevare la spalla"],
        aliases: ["One arm dumbbell row"],
      },
    },
    {
      id: "builtin-seated-cable-row",
      changes: {
        secondaryMuscles: ["biceps","shoulders"],
        description: "Esercizio di forza per i muscoli del dorso. Siediti con piedi stabili. Tira la maniglia verso l’addome. Ritorna senza oscillare.",
        instructions: ["Siediti con piedi stabili","Tira la maniglia verso l’addome","Ritorna senza oscillare"],
        commonMistakes: ["Slanciare il busto","Alzare le spalle"],
        aliases: ["Seated cable row"],
      },
    },
    {
      id: "builtin-chest-supported-row",
      changes: {
        secondaryMuscles: ["biceps","shoulders"],
        description: "Esercizio di forza per i muscoli del dorso. Appoggia il petto al supporto. Tira le maniglie verso il tronco. Rilascia con controllo.",
        instructions: ["Appoggia il petto al supporto","Tira le maniglie verso il tronco","Rilascia con controllo"],
        commonMistakes: ["Staccare il petto","Strattonare il carico"],
        aliases: ["Chest supported row"],
      },
    },
    {
      id: "builtin-straight-arm-pulldown",
      changes: {
        secondaryMuscles: ["triceps","core"],
        description: "Esercizio di forza per i muscoli del dorso. Afferra la barra alta con gomiti appena flessi. Portala verso le cosce. Ritorna mantenendo il busto stabile.",
        instructions: ["Afferra la barra alta con gomiti appena flessi","Portala verso le cosce","Ritorna mantenendo il busto stabile"],
        commonMistakes: ["Piegare molto i gomiti","Inarcare la schiena"],
        aliases: ["Straight arm pulldown"],
      },
    },
    {
      id: "builtin-overhead-press",
      changes: {
        secondaryMuscles: ["triceps","core"],
        description: "Esercizio di forza per i muscoli delle spalle. Parti con bilanciere davanti alle spalle. Spingi sopra la testa. Abbassa controllando il tronco.",
        instructions: ["Parti con bilanciere davanti alle spalle","Spingi sopra la testa","Abbassa controllando il tronco"],
        commonMistakes: ["Iperestendere la zona lombare","Usare le gambe"],
        aliases: ["Military press"],
      },
    },
    {
      id: "builtin-dumbbell-shoulder-press",
      changes: {
        secondaryMuscles: ["triceps"],
        description: "Esercizio di forza per i muscoli delle spalle. Porta i manubri all’altezza delle spalle. Spingi verso l’alto. Ritorna lentamente.",
        instructions: ["Porta i manubri all’altezza delle spalle","Spingi verso l’alto","Ritorna lentamente"],
        commonMistakes: ["Inarcare la schiena","Urtare i manubri"],
        aliases: ["Dumbbell shoulder press"],
      },
    },
    {
      id: "builtin-lateral-raise",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i muscoli delle spalle. Solleva i manubri lateralmente con gomiti morbidi. Arriva circa all’altezza delle spalle. Scendi lentamente.",
        instructions: ["Solleva i manubri lateralmente con gomiti morbidi","Arriva circa all’altezza delle spalle","Scendi lentamente"],
        commonMistakes: ["Slanciare il busto","Sollevare le spalle"],
        aliases: ["Dumbbell lateral raise"],
      },
    },
    {
      id: "builtin-cable-lateral-raise",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i muscoli delle spalle. Afferra il cavo basso. Solleva il braccio lateralmente. Ritorna controllando la tensione.",
        instructions: ["Afferra il cavo basso","Solleva il braccio lateralmente","Ritorna controllando la tensione"],
        commonMistakes: ["Inclinare il busto","Strattonare il cavo"],
        aliases: ["Cable lateral raise"],
      },
    },
    {
      id: "builtin-front-raise",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i muscoli delle spalle. Solleva i manubri davanti al corpo. Fermati circa all’altezza delle spalle. Abbassa lentamente.",
        instructions: ["Solleva i manubri davanti al corpo","Fermati circa all’altezza delle spalle","Abbassa lentamente"],
        commonMistakes: ["Oscillare","Inarcare la schiena"],
        aliases: ["Front raise"],
      },
    },
    {
      id: "builtin-reverse-fly",
      changes: {
        secondaryMuscles: ["back"],
        description: "Esercizio di forza per i muscoli delle spalle. Inclina il busto con schiena stabile. Apri le braccia lateralmente. Ritorna lentamente.",
        instructions: ["Inclina il busto con schiena stabile","Apri le braccia lateralmente","Ritorna lentamente"],
        commonMistakes: ["Usare slancio","Trasformare il gesto in rematore"],
        aliases: ["Reverse fly"],
      },
    },
    {
      id: "builtin-face-pull",
      changes: {
        secondaryMuscles: ["back"],
        description: "Esercizio di forza per i muscoli delle spalle. Afferra la corda all’altezza del viso. Tira verso il viso separando le mani. Ritorna controllando.",
        instructions: ["Afferra la corda all’altezza del viso","Tira verso il viso separando le mani","Ritorna controllando"],
        commonMistakes: ["Inarcare la schiena","Tirare verso il petto"],
        aliases: ["Face pull"],
      },
    },
    {
      id: "builtin-barbell-curl",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i bicipiti. Tieni i gomiti vicino al busto. Fletti i gomiti sollevando il bilanciere. Scendi lentamente.",
        instructions: ["Tieni i gomiti vicino al busto","Fletti i gomiti sollevando il bilanciere","Scendi lentamente"],
        commonMistakes: ["Oscillare il tronco","Piegare i polsi"],
        aliases: ["Barbell curl"],
      },
    },
    {
      id: "builtin-dumbbell-curl",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i bicipiti. Parti con braccia lungo i fianchi. Fletti i gomiti ruotando i palmi verso l’alto. Abbassa lentamente.",
        instructions: ["Parti con braccia lungo i fianchi","Fletti i gomiti ruotando i palmi verso l’alto","Abbassa lentamente"],
        commonMistakes: ["Slanciare i manubri","Avanzare molto i gomiti"],
        aliases: ["Dumbbell curl"],
      },
    },
    {
      id: "builtin-hammer-curl",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i bicipiti. Mantieni i palmi rivolti tra loro. Fletti i gomiti. Ritorna lentamente.",
        instructions: ["Mantieni i palmi rivolti tra loro","Fletti i gomiti","Ritorna lentamente"],
        commonMistakes: ["Oscillare il busto","Flettere i polsi"],
        aliases: ["Hammer curl"],
      },
    },
    {
      id: "builtin-incline-curl",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i bicipiti. Siediti sulla panca inclinata. Lascia le braccia pendere e fletti i gomiti. Scendi con controllo.",
        instructions: ["Siediti sulla panca inclinata","Lascia le braccia pendere e fletti i gomiti","Scendi con controllo"],
        commonMistakes: ["Spostare le spalle in avanti","Forzare l’allungamento"],
        aliases: ["Incline dumbbell curl"],
      },
    },
    {
      id: "builtin-cable-curl",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i bicipiti. Afferra il cavo basso. Fletti i gomiti mantenendoli stabili. Rilascia lentamente.",
        instructions: ["Afferra il cavo basso","Fletti i gomiti mantenendoli stabili","Rilascia lentamente"],
        commonMistakes: ["Usare il busto","Sollevare i gomiti"],
        aliases: ["Cable curl"],
      },
    },
    {
      id: "builtin-triceps-pushdown",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i tricipiti. Tieni i gomiti vicino ai fianchi. Estendi gli avambracci verso il basso. Ritorna lentamente.",
        instructions: ["Tieni i gomiti vicino ai fianchi","Estendi gli avambracci verso il basso","Ritorna lentamente"],
        commonMistakes: ["Muovere le spalle","Spingere con il peso del corpo"],
        aliases: ["Triceps pushdown"],
      },
    },
    {
      id: "builtin-overhead-triceps-extension",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i tricipiti. Porta il manubrio sopra la testa. Fletti i gomiti dietro la testa. Estendili con controllo.",
        instructions: ["Porta il manubrio sopra la testa","Fletti i gomiti dietro la testa","Estendili con controllo"],
        commonMistakes: ["Inarcare la schiena","Forzare la mobilità delle spalle"],
        aliases: ["Overhead dumbbell extension"],
      },
    },
    {
      id: "builtin-skull-crusher",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i tricipiti. Sdraiati con bilanciere sopra il petto. Fletti i gomiti portandolo verso la testa. Estendi lentamente.",
        instructions: ["Sdraiati con bilanciere sopra il petto","Fletti i gomiti portandolo verso la testa","Estendi lentamente"],
        commonMistakes: ["Aprire eccessivamente i gomiti","Perdere controllo del carico"],
        aliases: ["Lying triceps extension"],
      },
    },
    {
      id: "builtin-triceps-dip",
      changes: {
        secondaryMuscles: ["chest","shoulders"],
        description: "Esercizio di forza per i tricipiti. Sostieniti sulle parallele. Fletti i gomiti entro una corsa confortevole. Spingi verso l’alto.",
        instructions: ["Sostieniti sulle parallele","Fletti i gomiti entro una corsa confortevole","Spingi verso l’alto"],
        commonMistakes: ["Scendere oltre la mobilità disponibile","Rimbalzare"],
        aliases: ["Parallel bar dip"],
      },
    },
    {
      id: "builtin-squat",
      changes: {
        secondaryMuscles: ["glutes","core","hamstrings"],
        description: "Esercizio di forza per i quadricipiti. Posiziona il bilanciere sulle spalle. Fletti anche e ginocchia mantenendo i piedi stabili. Risali spingendo sul pavimento.",
        instructions: ["Posiziona il bilanciere sulle spalle","Fletti anche e ginocchia mantenendo i piedi stabili","Risali spingendo sul pavimento"],
        commonMistakes: ["Perdere stabilità dei piedi","Forzare la profondità"],
        aliases: ["Barbell squat"],
      },
    },
    {
      id: "builtin-goblet-squat",
      changes: {
        secondaryMuscles: ["glutes","core"],
        description: "Esercizio di forza per i quadricipiti. Tieni il manubrio davanti al petto. Scendi flettendo anche e ginocchia. Risali mantenendo il tronco stabile.",
        instructions: ["Tieni il manubrio davanti al petto","Scendi flettendo anche e ginocchia","Risali mantenendo il tronco stabile"],
        commonMistakes: ["Sollevare i talloni","Lasciare cadere il carico"],
        aliases: ["Goblet squat"],
      },
    },
    {
      id: "builtin-leg-press",
      changes: {
        secondaryMuscles: ["glutes","hamstrings"],
        description: "Esercizio di forza per i quadricipiti. Appoggia i piedi sulla pedana. Piega le ginocchia mantenendo il bacino sul sedile. Spingi senza rimbalzi.",
        instructions: ["Appoggia i piedi sulla pedana","Piega le ginocchia mantenendo il bacino sul sedile","Spingi senza rimbalzi"],
        commonMistakes: ["Staccare il bacino","Bloccare violentemente le ginocchia"],
        aliases: ["Leg press"],
      },
    },
    {
      id: "builtin-leg-extension",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i quadricipiti. Regola il perno in linea con il ginocchio. Estendi le gambe. Abbassa lentamente.",
        instructions: ["Regola il perno in linea con il ginocchio","Estendi le gambe","Abbassa lentamente"],
        commonMistakes: ["Slanciare il carico","Sollevare il bacino"],
        aliases: ["Leg extension"],
      },
    },
    {
      id: "builtin-bulgarian-split-squat",
      changes: {
        secondaryMuscles: ["glutes","core"],
        description: "Esercizio di forza per i quadricipiti. Appoggia il piede posteriore su un rialzo. Piega la gamba anteriore. Risali spingendo sul piede anteriore.",
        instructions: ["Appoggia il piede posteriore su un rialzo","Piega la gamba anteriore","Risali spingendo sul piede anteriore"],
        commonMistakes: ["Perdere equilibrio","Spingere soprattutto con la gamba posteriore"],
        aliases: ["Bulgarian split squat"],
      },
    },
    {
      id: "builtin-lunge",
      changes: {
        secondaryMuscles: ["glutes","core"],
        description: "Esercizio di forza per i quadricipiti. Fai un passo mantenendo il busto stabile. Piega entrambe le ginocchia. Torna alla posizione iniziale.",
        instructions: ["Fai un passo mantenendo il busto stabile","Piega entrambe le ginocchia","Torna alla posizione iniziale"],
        commonMistakes: ["Perdere stabilità del ginocchio","Cadere sul piede anteriore"],
        aliases: ["Dumbbell lunge"],
      },
    },
    {
      id: "builtin-step-up",
      changes: {
        secondaryMuscles: ["glutes","core"],
        description: "Esercizio di forza per i quadricipiti. Appoggia tutto il piede sul rialzo. Sali spingendo con la gamba sul rialzo. Scendi lentamente.",
        instructions: ["Appoggia tutto il piede sul rialzo","Sali spingendo con la gamba sul rialzo","Scendi lentamente"],
        commonMistakes: ["Spingersi troppo con il piede a terra","Usare un rialzo instabile"],
        aliases: ["Dumbbell step-up"],
      },
    },
    {
      id: "builtin-romanian-deadlift",
      changes: {
        secondaryMuscles: ["glutes","back","core"],
        description: "Esercizio di forza per i femorali. Fletti leggermente le ginocchia. Spingi indietro le anche con bilanciere vicino alle gambe. Ritorna estendendo le anche.",
        instructions: ["Fletti leggermente le ginocchia","Spingi indietro le anche con bilanciere vicino alle gambe","Ritorna estendendo le anche"],
        commonMistakes: ["Arrotondare la schiena","Trasformare il gesto in squat"],
        aliases: ["Romanian deadlift"],
      },
    },
    {
      id: "builtin-dumbbell-rdl",
      changes: {
        secondaryMuscles: ["glutes","back","core"],
        description: "Esercizio di forza per i femorali. Tieni i manubri vicino alle cosce. Porta indietro le anche. Risali senza inarcare la schiena.",
        instructions: ["Tieni i manubri vicino alle cosce","Porta indietro le anche","Risali senza inarcare la schiena"],
        commonMistakes: ["Allontanare i manubri","Forzare la discesa"],
        aliases: ["Dumbbell Romanian deadlift"],
      },
    },
    {
      id: "builtin-lying-leg-curl",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i femorali. Allinea le ginocchia al perno. Fletti le gambe verso i glutei. Rilascia lentamente.",
        instructions: ["Allinea le ginocchia al perno","Fletti le gambe verso i glutei","Rilascia lentamente"],
        commonMistakes: ["Sollevare il bacino","Slanciare il carico"],
        aliases: ["Lying leg curl"],
      },
    },
    {
      id: "builtin-seated-leg-curl",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i femorali. Regola sedile e supporti. Fletti le ginocchia contro il rullo. Ritorna lentamente.",
        instructions: ["Regola sedile e supporti","Fletti le ginocchia contro il rullo","Ritorna lentamente"],
        commonMistakes: ["Staccare il bacino","Rimbalzare"],
        aliases: ["Seated leg curl"],
      },
    },
    {
      id: "builtin-hip-thrust",
      changes: {
        secondaryMuscles: ["hamstrings","core"],
        description: "Esercizio di forza per i glutei. Appoggia la parte alta della schiena alla panca. Solleva il bacino spingendo sui piedi. Abbassa con controllo.",
        instructions: ["Appoggia la parte alta della schiena alla panca","Solleva il bacino spingendo sui piedi","Abbassa con controllo"],
        commonMistakes: ["Iperestendere la schiena","Spingere sulle punte"],
        aliases: ["Barbell hip thrust"],
      },
    },
    {
      id: "builtin-glute-bridge",
      changes: {
        secondaryMuscles: ["hamstrings","core"],
        description: "Esercizio di forza per i glutei. Sdraiati con ginocchia piegate. Solleva il bacino contraendo i glutei. Ritorna lentamente.",
        instructions: ["Sdraiati con ginocchia piegate","Solleva il bacino contraendo i glutei","Ritorna lentamente"],
        commonMistakes: ["Inarcare la schiena","Spingere con il collo"],
        aliases: ["Glute bridge"],
      },
    },
    {
      id: "builtin-cable-kickback",
      changes: {
        secondaryMuscles: ["hamstrings","core"],
        description: "Esercizio di forza per i glutei. Fissa la cavigliera al cavo basso. Estendi l’anca mantenendo il bacino stabile. Ritorna lentamente.",
        instructions: ["Fissa la cavigliera al cavo basso","Estendi l’anca mantenendo il bacino stabile","Ritorna lentamente"],
        commonMistakes: ["Ruotare il bacino","Inarcare la schiena"],
        aliases: ["Cable glute kickback"],
      },
    },
    {
      id: "builtin-hip-abduction",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i glutei. Siediti con bacino stabile. Apri le ginocchia contro i supporti. Richiudi lentamente.",
        instructions: ["Siediti con bacino stabile","Apri le ginocchia contro i supporti","Richiudi lentamente"],
        commonMistakes: ["Slanciare il busto","Rimbalzare"],
        aliases: ["Hip abduction machine"],
      },
    },
    {
      id: "builtin-standing-calf-raise",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i polpacci. Appoggia gli avampiedi sulla pedana. Solleva i talloni. Abbassali con controllo.",
        instructions: ["Appoggia gli avampiedi sulla pedana","Solleva i talloni","Abbassali con controllo"],
        commonMistakes: ["Rimbalzare","Ruotare le caviglie"],
        aliases: ["Standing calf raise"],
      },
    },
    {
      id: "builtin-seated-calf-raise",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i polpacci. Siediti con supporti sulle cosce. Solleva i talloni. Scendi lentamente.",
        instructions: ["Siediti con supporti sulle cosce","Solleva i talloni","Scendi lentamente"],
        commonMistakes: ["Usare slancio","Accorciare inutilmente la corsa"],
        aliases: ["Seated calf raise"],
      },
    },
    {
      id: "builtin-plank",
      changes: {
        secondaryMuscles: ["shoulders","glutes"],
        description: "Esercizio di forza per i muscoli del tronco. Appoggia avambracci e punte dei piedi. Mantieni tronco e bacino allineati. Respira durante la tenuta.",
        instructions: ["Appoggia avambracci e punte dei piedi","Mantieni tronco e bacino allineati","Respira durante la tenuta"],
        commonMistakes: ["Trattenere il respiro","Lasciare cadere il bacino"],
        aliases: ["Front plank"],
      },
    },
    {
      id: "builtin-side-plank",
      changes: {
        secondaryMuscles: ["shoulders","glutes"],
        description: "Esercizio di forza per i muscoli del tronco. Appoggia un avambraccio sotto la spalla. Solleva il bacino. Mantieni l’allineamento respirando.",
        instructions: ["Appoggia un avambraccio sotto la spalla","Solleva il bacino","Mantieni l’allineamento respirando"],
        commonMistakes: ["Ruotare il tronco","Affondare nella spalla"],
        aliases: ["Side plank"],
      },
    },
    {
      id: "builtin-dead-bug",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i muscoli del tronco. Sdraiati con anche e ginocchia piegate. Estendi braccio e gamba opposti. Ritorna mantenendo stabile il tronco.",
        instructions: ["Sdraiati con anche e ginocchia piegate","Estendi braccio e gamba opposti","Ritorna mantenendo stabile il tronco"],
        commonMistakes: ["Inarcare la schiena","Muoversi troppo velocemente"],
        aliases: ["Dead bug"],
      },
    },
    {
      id: "builtin-bird-dog",
      changes: {
        secondaryMuscles: ["glutes","back","shoulders"],
        description: "Esercizio di forza per i muscoli del tronco. Parti in quadrupedia. Estendi braccio e gamba opposti. Ritorna senza ruotare il bacino.",
        instructions: ["Parti in quadrupedia","Estendi braccio e gamba opposti","Ritorna senza ruotare il bacino"],
        commonMistakes: ["Sollevare troppo la gamba","Ruotare il tronco"],
        aliases: ["Bird dog"],
      },
    },
    {
      id: "builtin-pallof-press",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i muscoli del tronco. Posizionati lateralmente al cavo. Spingi le mani davanti al petto resistendo alla rotazione. Riporta le mani al petto.",
        instructions: ["Posizionati lateralmente al cavo","Spingi le mani davanti al petto resistendo alla rotazione","Riporta le mani al petto"],
        commonMistakes: ["Ruotare il busto","Trattenere il respiro"],
        aliases: ["Pallof press"],
      },
    },
    {
      id: "builtin-crunch",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di forza per i muscoli del tronco. Sdraiati con ginocchia piegate. Solleva le scapole flettendo il tronco. Scendi lentamente.",
        instructions: ["Sdraiati con ginocchia piegate","Solleva le scapole flettendo il tronco","Scendi lentamente"],
        commonMistakes: ["Tirare il collo","Usare slancio"],
        aliases: ["Abdominal crunch"],
      },
    },
    {
      id: "builtin-hanging-knee-raise",
      changes: {
        secondaryMuscles: ["hips"],
        description: "Esercizio di forza per i muscoli del tronco. Appenditi alla sbarra. Solleva le ginocchia controllando il bacino. Abbassa senza oscillare.",
        instructions: ["Appenditi alla sbarra","Solleva le ginocchia controllando il bacino","Abbassa senza oscillare"],
        commonMistakes: ["Slanciarsi","Inarcare la schiena"],
        aliases: ["Hanging knee raise"],
      },
    },
    {
      id: "builtin-wall-slides",
      changes: {
        secondaryMuscles: ["back"],
        description: "Esercizio di mobilità per i muscoli delle spalle. Appoggia gli avambracci al muro. Falli scorrere verso l’alto. Ritorna mantenendo il tronco stabile.",
        instructions: ["Appoggia gli avambracci al muro","Falli scorrere verso l’alto","Ritorna mantenendo il tronco stabile"],
        commonMistakes: ["Inarcare la schiena","Forzare il contatto"],
        aliases: ["Wall slides"],
      },
    },
    {
      id: "builtin-cat-cow",
      changes: {
        secondaryMuscles: ["core"],
        description: "Esercizio di mobilità per i muscoli del dorso. Parti in quadrupedia. Alterna flessione ed estensione della colonna. Coordina il movimento con il respiro.",
        instructions: ["Parti in quadrupedia","Alterna flessione ed estensione della colonna","Coordina il movimento con il respiro"],
        commonMistakes: ["Forzare il collo","Muoversi a scatti"],
        aliases: ["Cat cow"],
      },
    },
    {
      id: "builtin-thoracic-rotation",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di mobilità per i muscoli del dorso. Parti in quadrupedia con una mano dietro la testa. Ruota il torace verso l’alto. Ritorna lentamente.",
        instructions: ["Parti in quadrupedia con una mano dietro la testa","Ruota il torace verso l’alto","Ritorna lentamente"],
        commonMistakes: ["Ruotare soprattutto il bacino","Forzare il collo"],
        aliases: ["Thoracic rotation"],
      },
    },
    {
      id: "builtin-thoracic-extension",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di mobilità per i muscoli del dorso. Posiziona il rullo sotto il dorso. Sostieni la testa e estendi dolcemente il torace. Ritorna e cambia posizione.",
        instructions: ["Posiziona il rullo sotto il dorso","Sostieni la testa e estendi dolcemente il torace","Ritorna e cambia posizione"],
        commonMistakes: ["Premere sulla zona lombare","Forzare l’estensione"],
        aliases: ["Foam roller thoracic extension"],
      },
    },
    {
      id: "builtin-chin-tuck",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di mobilità per i muscoli del collo. Mantieni lo sguardo orizzontale. Retrai delicatamente il mento. Rilascia senza inclinare la testa.",
        instructions: ["Mantieni lo sguardo orizzontale","Retrai delicatamente il mento","Rilascia senza inclinare la testa"],
        commonMistakes: ["Abbassare il mento","Spingere con forza"],
        aliases: ["Chin tuck"],
      },
    },
    {
      id: "builtin-shoulder-circles",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di mobilità per i muscoli delle spalle. Mantieni le braccia rilassate. Descrivi cerchi con le spalle. Inverti il senso.",
        instructions: ["Mantieni le braccia rilassate","Descrivi cerchi con le spalle","Inverti il senso"],
        commonMistakes: ["Forzare l’ampiezza","Irrigidire il collo"],
        aliases: ["Shoulder circles"],
      },
    },
    {
      id: "builtin-hip-circles",
      changes: {
        secondaryMuscles: ["core"],
        description: "Esercizio di mobilità per i muscoli delle anche. Stai in piedi con appoggio stabile. Descrivi cerchi controllati con il bacino. Inverti il senso.",
        instructions: ["Stai in piedi con appoggio stabile","Descrivi cerchi controllati con il bacino","Inverti il senso"],
        commonMistakes: ["Muovere a scatti","Forzare la zona lombare"],
        aliases: ["Hip circles"],
      },
    },
    {
      id: "builtin-90-90-hip",
      changes: {
        secondaryMuscles: ["glutes"],
        description: "Esercizio di mobilità per i muscoli delle anche. Siediti con entrambe le ginocchia piegate a circa 90 gradi. Ruota le anche cambiando lato. Usa le mani come supporto se necessario.",
        instructions: ["Siediti con entrambe le ginocchia piegate a circa 90 gradi","Ruota le anche cambiando lato","Usa le mani come supporto se necessario"],
        commonMistakes: ["Forzare le ginocchia","Perdere controllo del movimento"],
        aliases: ["90/90 hip mobility"],
      },
    },
    {
      id: "builtin-deep-squat-hold",
      changes: {
        secondaryMuscles: ["quadriceps","glutes","calves"],
        description: "Esercizio di mobilità per i muscoli delle anche. Scendi in squat entro una profondità confortevole. Mantieni i piedi stabili. Respira durante la tenuta.",
        instructions: ["Scendi in squat entro una profondità confortevole","Mantieni i piedi stabili","Respira durante la tenuta"],
        commonMistakes: ["Forzare la profondità","Ignorare il dolore"],
        aliases: ["Deep squat hold"],
      },
    },
    {
      id: "builtin-ankle-mobility",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di mobilità per i polpacci. Posiziona un piede davanti al muro. Avvicina il ginocchio al muro mantenendo il tallone a terra. Ritorna lentamente.",
        instructions: ["Posiziona un piede davanti al muro","Avvicina il ginocchio al muro mantenendo il tallone a terra","Ritorna lentamente"],
        commonMistakes: ["Sollevare il tallone","Far collassare il piede"],
        aliases: ["Knee to wall ankle mobility"],
      },
    },
    {
      id: "builtin-scapular-pushup",
      changes: {
        secondaryMuscles: ["chest","core"],
        description: "Esercizio di mobilità per i muscoli delle spalle. Parti in posizione di piegamento con gomiti estesi. Avvicina le scapole. Allontanale spingendo il pavimento.",
        instructions: ["Parti in posizione di piegamento con gomiti estesi","Avvicina le scapole","Allontanale spingendo il pavimento"],
        commonMistakes: ["Piegare i gomiti","Lasciare cadere il bacino"],
        aliases: ["Scapular push-up"],
      },
    },
    {
      id: "builtin-pelvic-tilt",
      changes: {
        secondaryMuscles: ["glutes"],
        description: "Esercizio di mobilità per i muscoli del tronco. Sdraiati con ginocchia piegate. Alterna delicatamente retroversione e antiversione. Respira senza forzare.",
        instructions: ["Sdraiati con ginocchia piegate","Alterna delicatamente retroversione e antiversione","Respira senza forzare"],
        commonMistakes: ["Sollevare il bacino","Forzare la zona lombare"],
        aliases: ["Pelvic tilt"],
      },
    },
    {
      id: "builtin-chest-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i pettorali. Appoggia un avambraccio a un supporto. Ruota delicatamente il busto in direzione opposta. Mantieni respirando.",
        instructions: ["Appoggia un avambraccio a un supporto","Ruota delicatamente il busto in direzione opposta","Mantieni respirando"],
        commonMistakes: ["Forzare la spalla","Rimbalzare"],
        aliases: ["Pectoral stretch"],
      },
    },
    {
      id: "builtin-hamstring-stretch",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di allungamento per i femorali. Estendi una gamba davanti a te. Inclina il busto dalle anche. Mantieni una tensione moderata.",
        instructions: ["Estendi una gamba davanti a te","Inclina il busto dalle anche","Mantieni una tensione moderata"],
        commonMistakes: ["Arrotondare eccessivamente la schiena","Forzare il ginocchio"],
        aliases: ["Hamstring stretch"],
      },
    },
    {
      id: "builtin-quadriceps-stretch",
      changes: {
        secondaryMuscles: ["hips"],
        description: "Esercizio di allungamento per i quadricipiti. Afferra una caviglia dietro il corpo. Avvicina il tallone al gluteo. Mantieni il bacino stabile.",
        instructions: ["Afferra una caviglia dietro il corpo","Avvicina il tallone al gluteo","Mantieni il bacino stabile"],
        commonMistakes: ["Inarcare la schiena","Tirare con forza"],
        aliases: ["Quadriceps stretch"],
      },
    },
    {
      id: "builtin-hip-flexor-stretch",
      changes: {
        secondaryMuscles: ["quadriceps"],
        description: "Esercizio di allungamento per i muscoli delle anche. Parti in affondo con un ginocchio a terra. Porta il bacino in lieve retroversione. Avanza delicatamente.",
        instructions: ["Parti in affondo con un ginocchio a terra","Porta il bacino in lieve retroversione","Avanza delicatamente"],
        commonMistakes: ["Inarcare la schiena","Forzare l’affondo"],
        aliases: ["Hip flexor stretch"],
      },
    },
    {
      id: "builtin-glute-stretch",
      changes: {
        secondaryMuscles: ["hips"],
        description: "Esercizio di allungamento per i glutei. Sdraiati e incrocia una caviglia sulla coscia opposta. Avvicina la coscia al busto. Mantieni respirando.",
        instructions: ["Sdraiati e incrocia una caviglia sulla coscia opposta","Avvicina la coscia al busto","Mantieni respirando"],
        commonMistakes: ["Premere sul ginocchio","Sollevare la testa"],
        aliases: ["Glute stretch"],
      },
    },
    {
      id: "builtin-piriformis-stretch",
      changes: {
        secondaryMuscles: ["hips"],
        description: "Esercizio di allungamento per i glutei. Sdraiati con gambe piegate. Incrocia una caviglia sul ginocchio opposto. Avvicina la coscia senza forzare.",
        instructions: ["Sdraiati con gambe piegate","Incrocia una caviglia sul ginocchio opposto","Avvicina la coscia senza forzare"],
        commonMistakes: ["Torcere il ginocchio","Rimbalzare"],
        aliases: ["Piriformis stretch"],
      },
    },
    {
      id: "builtin-calf-stretch",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di allungamento per i polpacci. Appoggia le mani al muro e porta un piede indietro. Mantieni il tallone a terra. Sposta il peso in avanti.",
        instructions: ["Appoggia le mani al muro e porta un piede indietro","Mantieni il tallone a terra","Sposta il peso in avanti"],
        commonMistakes: ["Sollevare il tallone","Ruotare il piede"],
        aliases: ["Calf stretch"],
      },
    },
    {
      id: "builtin-lat-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i muscoli del dorso. Afferra un supporto stabile davanti a te. Porta indietro le anche. Mantieni il torace rilassato.",
        instructions: ["Afferra un supporto stabile davanti a te","Porta indietro le anche","Mantieni il torace rilassato"],
        commonMistakes: ["Forzare le spalle","Trattenere il respiro"],
        aliases: ["Lat stretch"],
      },
    },
    {
      id: "builtin-triceps-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i tricipiti. Porta un braccio sopra la testa. Piega il gomito e accompagnalo con l’altra mano. Mantieni senza forzare.",
        instructions: ["Porta un braccio sopra la testa","Piega il gomito e accompagnalo con l’altra mano","Mantieni senza forzare"],
        commonMistakes: ["Tirare il gomito con forza","Inarcare la schiena"],
        aliases: ["Triceps stretch"],
      },
    },
    {
      id: "builtin-upper-trap-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i muscoli del collo. Siediti con spalle rilassate. Inclina la testa lateralmente. Mantieni senza tirare.",
        instructions: ["Siediti con spalle rilassate","Inclina la testa lateralmente","Mantieni senza tirare"],
        commonMistakes: ["Ruotare bruscamente il collo","Sollevare la spalla"],
        aliases: ["Upper trapezius stretch"],
      },
    },
    {
      id: "builtin-child-pose",
      changes: {
        secondaryMuscles: ["hips","shoulders"],
        description: "Esercizio di allungamento per i muscoli del dorso. Parti in ginocchio. Porta il bacino verso i talloni e le braccia avanti. Respira rilassando il tronco.",
        instructions: ["Parti in ginocchio","Porta il bacino verso i talloni e le braccia avanti","Respira rilassando il tronco"],
        commonMistakes: ["Forzare le ginocchia","Trattenere il respiro"],
        aliases: ["Child pose"],
      },
    },
    {
      id: "builtin-cobra-stretch",
      changes: {
        secondaryMuscles: ["hips"],
        description: "Esercizio di allungamento per i muscoli del tronco. Sdraiati prono con mani sotto le spalle. Solleva dolcemente il torace. Mantieni una corsa confortevole.",
        instructions: ["Sdraiati prono con mani sotto le spalle","Solleva dolcemente il torace","Mantieni una corsa confortevole"],
        commonMistakes: ["Forzare la zona lombare","Sollevare le spalle"],
        aliases: ["Cobra stretch"],
      },
    },
    {
      id: "builtin-chest-doorway-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i pettorali. Appoggia gli avambracci agli stipiti. Avanza lentamente con un piede. Mantieni una tensione moderata.",
        instructions: ["Appoggia gli avambracci agli stipiti","Avanza lentamente con un piede","Mantieni una tensione moderata"],
        commonMistakes: ["Spingere troppo avanti","Forzare le spalle"],
        aliases: ["Doorway pec stretch"],
      },
    },
    {
      id: "builtin-chest-wall-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i pettorali. Appoggia un avambraccio al muro. Ruota il busto dalla parte opposta. Mantieni respirando.",
        instructions: ["Appoggia un avambraccio al muro","Ruota il busto dalla parte opposta","Mantieni respirando"],
        commonMistakes: ["Torcere il braccio","Forzare la rotazione"],
        aliases: ["Wall pec stretch"],
      },
    },
    {
      id: "builtin-chest-foam-roller-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i pettorali. Sdraiati longitudinalmente sul rullo sostenendo la testa. Apri le braccia lateralmente. Respira mantenendo una posizione comoda.",
        instructions: ["Sdraiati longitudinalmente sul rullo sostenendo la testa","Apri le braccia lateralmente","Respira mantenendo una posizione comoda"],
        commonMistakes: ["Perdere equilibrio","Forzare le braccia a terra"],
        aliases: ["Foam roller pec stretch"],
      },
    },
    {
      id: "builtin-chest-corner-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i pettorali. Posiziona gli avambracci sulle due pareti. Avanza lentamente verso l’angolo. Mantieni la tensione moderata.",
        instructions: ["Posiziona gli avambracci sulle due pareti","Avanza lentamente verso l’angolo","Mantieni la tensione moderata"],
        commonMistakes: ["Inarcare la schiena","Forzare le spalle"],
        aliases: ["Corner pec stretch"],
      },
    },
    {
      id: "builtin-standing-hamstring-stretch",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di allungamento per i femorali. Porta un tallone davanti a te. Inclina il busto dalle anche. Mantieni il ginocchio morbido.",
        instructions: ["Porta un tallone davanti a te","Inclina il busto dalle anche","Mantieni il ginocchio morbido"],
        commonMistakes: ["Curvare eccessivamente la schiena","Rimbalzare"],
        aliases: ["Standing hamstring stretch"],
      },
    },
    {
      id: "builtin-supine-hamstring-stretch",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di allungamento per i femorali. Sdraiati e solleva una gamba sostenendo la coscia. Estendi gradualmente il ginocchio. Mantieni respirando.",
        instructions: ["Sdraiati e solleva una gamba sostenendo la coscia","Estendi gradualmente il ginocchio","Mantieni respirando"],
        commonMistakes: ["Tirare la gamba con forza","Sollevare il bacino"],
        aliases: ["Supine hamstring stretch"],
      },
    },
    {
      id: "builtin-seated-hamstring-stretch",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di allungamento per i femorali. Siediti con una gamba distesa. Inclina il busto dalle anche. Mantieni una tensione moderata.",
        instructions: ["Siediti con una gamba distesa","Inclina il busto dalle anche","Mantieni una tensione moderata"],
        commonMistakes: ["Forzare il contatto con il piede","Rimbalzare"],
        aliases: ["Seated hamstring stretch"],
      },
    },
    {
      id: "builtin-standing-quadriceps-stretch",
      changes: {
        secondaryMuscles: ["hips"],
        description: "Esercizio di allungamento per i quadricipiti. Usa un supporto per l’equilibrio. Afferra una caviglia dietro di te. Mantieni le ginocchia vicine.",
        instructions: ["Usa un supporto per l’equilibrio","Afferra una caviglia dietro di te","Mantieni le ginocchia vicine"],
        commonMistakes: ["Inarcare la schiena","Tirare lateralmente il ginocchio"],
        aliases: ["Standing quad stretch"],
      },
    },
    {
      id: "builtin-side-lying-quadriceps-stretch",
      changes: {
        secondaryMuscles: ["hips"],
        description: "Esercizio di allungamento per i quadricipiti. Sdraiati sul fianco. Afferra la caviglia della gamba superiore. Avvicina il tallone al gluteo.",
        instructions: ["Sdraiati sul fianco","Afferra la caviglia della gamba superiore","Avvicina il tallone al gluteo"],
        commonMistakes: ["Ruotare il bacino","Forzare il ginocchio"],
        aliases: ["Side lying quad stretch"],
      },
    },
    {
      id: "builtin-half-kneeling-hip-flexor-stretch",
      changes: {
        secondaryMuscles: ["quadriceps"],
        description: "Esercizio di allungamento per i muscoli delle anche. Appoggia un ginocchio a terra. Contrai il gluteo della gamba posteriore. Avanza leggermente con il bacino.",
        instructions: ["Appoggia un ginocchio a terra","Contrai il gluteo della gamba posteriore","Avanza leggermente con il bacino"],
        commonMistakes: ["Inarcare la schiena","Spingere troppo avanti"],
        aliases: ["Half kneeling hip flexor stretch"],
      },
    },
    {
      id: "builtin-couch-stretch",
      changes: {
        secondaryMuscles: ["quadriceps"],
        description: "Esercizio di allungamento per i muscoli delle anche. Appoggia il ginocchio vicino a un supporto imbottito con piede rialzato. Mantieni il bacino stabile. Raddrizza il busto quanto tollerato.",
        instructions: ["Appoggia il ginocchio vicino a un supporto imbottito con piede rialzato","Mantieni il bacino stabile","Raddrizza il busto quanto tollerato"],
        commonMistakes: ["Forzare la flessione del ginocchio","Iperestendere la schiena"],
        aliases: ["Couch stretch"],
      },
    },
    {
      id: "builtin-figure-four-glute-stretch",
      changes: {
        secondaryMuscles: ["hips"],
        description: "Esercizio di allungamento per i glutei. Sdraiati e incrocia una caviglia sulla coscia opposta. Afferra la coscia di supporto. Avvicinala al busto.",
        instructions: ["Sdraiati e incrocia una caviglia sulla coscia opposta","Afferra la coscia di supporto","Avvicinala al busto"],
        commonMistakes: ["Premere sul ginocchio","Tirare a scatti"],
        aliases: ["Figure four stretch"],
      },
    },
    {
      id: "builtin-seated-glute-stretch",
      changes: {
        secondaryMuscles: ["hips"],
        description: "Esercizio di allungamento per i glutei. Siediti con un piede a terra. Incrocia la caviglia opposta sulla coscia. Inclina il busto dalle anche.",
        instructions: ["Siediti con un piede a terra","Incrocia la caviglia opposta sulla coscia","Inclina il busto dalle anche"],
        commonMistakes: ["Premere sul ginocchio","Curvare eccessivamente la schiena"],
        aliases: ["Seated figure four stretch"],
      },
    },
    {
      id: "builtin-standing-calf-wall-stretch",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di allungamento per i polpacci. Porta una gamba indietro con ginocchio disteso. Mantieni il tallone a terra. Avanza verso il muro.",
        instructions: ["Porta una gamba indietro con ginocchio disteso","Mantieni il tallone a terra","Avanza verso il muro"],
        commonMistakes: ["Ruotare il piede","Sollevare il tallone"],
        aliases: ["Wall calf stretch"],
      },
    },
    {
      id: "builtin-bent-knee-calf-stretch",
      changes: {
        secondaryMuscles: [],
        description: "Esercizio di allungamento per i polpacci. Porta un piede indietro. Piega leggermente il ginocchio posteriore mantenendo il tallone a terra. Mantieni la tensione.",
        instructions: ["Porta un piede indietro","Piega leggermente il ginocchio posteriore mantenendo il tallone a terra","Mantieni la tensione"],
        commonMistakes: ["Sollevare il tallone","Forzare la caviglia"],
        aliases: ["Soleus stretch"],
      },
    },
    {
      id: "builtin-kneeling-lat-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i muscoli del dorso. Inginocchiati davanti a una panca. Appoggia le mani e porta indietro le anche. Abbassa dolcemente il torace.",
        instructions: ["Inginocchiati davanti a una panca","Appoggia le mani e porta indietro le anche","Abbassa dolcemente il torace"],
        commonMistakes: ["Inarcare la schiena","Forzare le spalle"],
        aliases: ["Kneeling lat stretch"],
      },
    },
    {
      id: "builtin-standing-lat-wall-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i muscoli del dorso. Appoggia le mani al muro. Porta indietro le anche inclinando il busto. Mantieni respirando.",
        instructions: ["Appoggia le mani al muro","Porta indietro le anche inclinando il busto","Mantieni respirando"],
        commonMistakes: ["Forzare la flessione delle spalle","Inarcare la schiena"],
        aliases: ["Standing wall lat stretch"],
      },
    },
    {
      id: "builtin-overhead-triceps-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i tricipiti. Solleva un braccio e piega il gomito. Accompagna il gomito con l’altra mano. Mantieni una tensione moderata.",
        instructions: ["Solleva un braccio e piega il gomito","Accompagna il gomito con l’altra mano","Mantieni una tensione moderata"],
        commonMistakes: ["Tirare con forza","Inarcare la schiena"],
        aliases: ["Overhead triceps stretch"],
      },
    },
    {
      id: "builtin-levator-scapulae-stretch",
      changes: {
        secondaryMuscles: ["shoulders"],
        description: "Esercizio di allungamento per i muscoli del collo. Siediti con una spalla rilassata. Ruota la testa verso il lato opposto e guarda verso l’ascella. Mantieni delicatamente.",
        instructions: ["Siediti con una spalla rilassata","Ruota la testa verso il lato opposto e guarda verso l’ascella","Mantieni delicatamente"],
        commonMistakes: ["Tirare la testa con forza","Forzare la rotazione"],
        aliases: ["Levator scapulae stretch"],
      },
    },
  ],
} satisfies CatalogMigration;
