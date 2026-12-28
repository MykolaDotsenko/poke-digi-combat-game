/** What the fight does to the arena at the Border: 0..1. The picture of the fight writes it, the arena follows. */
export const border = {
  /** morning comes when he has eaten his fill */ dawn: 0,
  /** he has swallowed the light */ dark: 0,
  /** how much of his strength is gone: so far has the furrow been cut */ cut: 0,
};
export const quietBorder = () => void Object.assign(border, { dawn: 0, dark: 0, cut: 0 });
