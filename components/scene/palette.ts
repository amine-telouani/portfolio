// Scene colours (approved palette, neutral room)
export const palette = {
  night: "#0F1424", // room background
  // Material albedos are lighter than the on-screen result: night lighting darkens them
  // to roughly the approved blue-slate #2A3142.
  wall: "#7D8899", // blue-slate walls
  wallTrim: "#454D63", // baseboards
  floor: "#4A3B30", // dark wood floor
  // Rug albedo is a cool grey so the amber lamp lands it on warm grey (#6E665E) on screen
  rug: "#737A84", // warm grey rug
  lamp: "#FFB23F", // warm amber light
  glow: "#5CE1E6", // cyan screen / instrument glow
  panel: "#18191C", // UI panels
  text: "#ECEAE5" // UI text
} as const;
