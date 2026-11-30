// Scene-wide events, kept tiny so the page shell can import it without loading the 3D code.
// "use" fires whenever an object is used: click, hint, E key, menu, or the console opening the game.
export const sceneEvents = new EventTarget();
export const emitUse = (id: string) => sceneEvents.dispatchEvent(new CustomEvent("use", { detail: id }));
