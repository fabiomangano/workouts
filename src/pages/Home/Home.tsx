
// import { PhotoCredit } from "../../components/shared";
import { PageBackground } from "./PageBackground";
import { NoWorkoutPlan } from "./NoWorkoutPlan";
// import { AppHeader } from "../../components/layout/AppHeader";


export function Home() {
  return (
    <section className="relative flex min-h-dvh flex-1 flex-col overflow-hidden bg-app-bg">

      {/* <AppHeader></AppHeader> */}

      <PageBackground src="/images/woman-squat.jpg" />

      <NoWorkoutPlan
        eyebrow="Allenamento"
        title="Inizia qui"
        description="Crea la tua prima scheda"
        action={{
          label: "Crea la tua prima scheda",
          to: "/workout-plans/new",
        }}
      />

      {/* <PhotoCredit>
        Photo by Sushil Ghimire on Unsplash
      </PhotoCredit> */}
    </section>
  );
}