import { FormCheckStudio } from "@/components/form-check-client";

export default async function FormCheckPage({
  searchParams,
}: {
  searchParams: Promise<{ lift?: string }>;
}) {
  const { lift } = await searchParams;
  const initialLift =
    lift === "deadlift" || lift === "bench" || lift === "ohp" || lift === "squat"
      ? lift
      : "squat";

  return <FormCheckStudio initialLift={initialLift} />;
}
