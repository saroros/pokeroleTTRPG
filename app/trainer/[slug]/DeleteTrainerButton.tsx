"use client";

import { deleteTrainer } from "@/app/actions/trainer";

export default function DeleteTrainerButton({ trainerSlug }: { trainerSlug: string }) {
  return (
    <form
      action={deleteTrainer}
      onSubmit={(e) => {
        const ok = window.confirm(
          "Trainer wirklich löschen?\n\nAlle Pokémon dieses Trainers werden ebenfalls gelöscht.\nDas kann nicht rückgängig gemacht werden."
        );
        if (!ok) e.preventDefault();
      }}
    >
      <input type="hidden" name="trainerSlug" value={trainerSlug} />
      <button type="submit" className="btn-danger">
        🗑 Trainer löschen
      </button>
    </form>
  );
}
