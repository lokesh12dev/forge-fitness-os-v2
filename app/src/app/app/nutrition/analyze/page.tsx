import { requireUser } from "@/lib/auth";
import { MealAnalyzer } from "@/components/meal-analyzer";

export default async function MealAnalysisPage() {
  await requireUser();
  return <MealAnalyzer />;
}
