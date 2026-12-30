import { useNavigate } from "react-router";
import { useApp } from "../store";
import { ArrowLeft } from "lucide-react";
import { needsFoodChoice } from "../lib/allergyCard";
import { questions } from "../onboardingData";
import { AllergyCardBody } from "./AllergyCardBody";

const symptomLabels = ["Rarely", "Sometimes", "Always", "Severely"];
const symptomColors = ["#6d7854", "#fac905", "#c8a104", "#DA1E28"];

export function OnboardingCard() {
  const nav = useNavigate();
  const { profile, setOnboardingComplete } = useApp();
  const conditions = profile.condition.filter((c) => c !== "I'd rather not say");
  const symptomLevel = profile.symptomatic;
  const answered = symptomLevel >= 0;
  const color = answered ? symptomColors[symptomLevel] : "#dbcdbd";

  const back = () => {
    nav(`/onboarding/${questions.length}`);
  };

  return (
    <div className="flex flex-col h-full overflow-auto bg-white px-6 pt-6">
      {/* Back button */}
      <button
        onClick={back}
        className="flex items-center gap-2 text-[#525a3f] mb-4 -ml-2 p-2"
      >
        <ArrowLeft size={20} />
        <span>Back</span>
      </button>

      <h2 className="text-[#100d09] mb-6">Here's your allergy card.</h2>

      {/* The minimum height keeps the card readable when large text fills the header. */}
      <div className="flex-1 min-h-60 overflow-auto">
        <div className="rounded-xl border border-[#dbcdbd] overflow-hidden shadow-sm">
          <div className="h-2" style={{ background: color }} />
          <div className="p-5">
            {profile.name && (
              <>
                <p className="text-[#846848] text-[13px] mb-1">Name</p>
                <p className="text-[#100d09] mb-4">{profile.name}</p>
              </>
            )}

            {conditions.length > 0 && (
              <>
                <p className="text-[#846848] text-[13px] mb-1">Gluten free because</p>
                <p className="text-[#100d09] mb-4">{conditions.join(", ")}</p>
              </>
            )}

            {answered && (
              <>
                <div className="flex gap-1 mb-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-2 flex-1 rounded-full"
                      style={{ background: i <= symptomLevel ? color : "#dbcdbd" }}
                    />
                  ))}
                </div>
                <p className="text-[13px] text-[#846848] mb-4">
                  Symptomatic: {symptomLabels[symptomLevel]}
                </p>
              </>
            )}

            <AllergyCardBody profile={profile} lang="en" />
            {needsFoodChoice(profile) && (
              <p className="mt-4 text-[13px] text-[#6b5530]">
                Some or all of your safe foods aren't here yet, because of something you wrote. Tap Edit my card to choose foods you can eat.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="pb-8 pt-4 flex flex-col gap-2">
        <button
          onClick={() => {
            setOnboardingComplete(true);
            nav("/explore", { state: { view: "list" } });
          }}
          className="w-full py-3.5 bg-[#525a3f] text-white rounded-lg"
        >
          Looks good — let's go
        </button>
        <button
          onClick={() => nav("/edit-card")}
          className="w-full py-3 text-[#525a3f] bg-transparent"
        >
          Edit my card
        </button>
      </div>
    </div>
  );
}
