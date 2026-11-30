import { Input } from "@/components/ui";

export function WorkoutExerciseFields({ exercises }: { exercises: { id: string; name: string }[] }) {
  return [0, 1, 2, 3].map((index) => (
    <fieldset key={index} className="space-y-2">
      <legend>Exercise {index + 1}</legend>
      <label className="block">
        Movement
        <select name={`exercise-${index}`} required={index === 0}
          className="block min-h-12 w-full rounded-[var(--radius-card)] bg-surface-raised px-3">
          <option value="">Select an exercise</option>
          {exercises.map((exercise) => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-2">
        <Input label="Sets" name={`sets-${index}`} type="number" defaultValue="3" min={1} max={12} />
        <Input label="Reps" name={`reps-${index}`} type="number" defaultValue="8" min={1} max={100} />
        <Input label="Rest (s)" name={`rest-${index}`} type="number" defaultValue="90" min={0} max={600} />
      </div>
    </fieldset>
  ));
}
