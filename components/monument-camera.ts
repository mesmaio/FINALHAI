import { CatmullRomCurve3, Vector3, type PerspectiveCamera } from "three";

/** The flight, as [turn in degrees, height, distance]. It starts low over the fields, rises round the back and comes down before the great dome in the sun. */
const FLIGHT = [[-26, 13, 104], [24, 19, 92], [100, 36, 92], [190, 46, 96], [284, 30, 88], [340, 14, 66]];
const path = new CatmullRomCurve3(FLIGHT.map(([turn, height, far]) => new Vector3(turn, height, far)), false, "centripetal");
const MIDDLE = { x: 7, z: -2 }; // between the great hall and the houses
const at = new Vector3(), frame = Math.tan(17 * Math.PI / 180);

export function cameraAt(camera: PerspectiveCamera, progress: number, yaw: number, aspect: number) {
  path.getPointAt(Math.min(1, Math.max(0, progress)), at); // "At" keeps one steady speed along the whole flight
  // A tall screen steps back until the whole monument fits
  const far = at.z * Math.max(1, 1.18 / aspect), turn = at.x * Math.PI / 180 + yaw;
  // Look at the terraces, or higher where the menu bar would cut off the spire
  const aim = Math.atan2(11 - at.y, far), tip = Math.atan2(34 - at.y, far) - Math.atan(frame * (aspect > 1 ? .74 : .5));
  camera.position.set(MIDDLE.x + Math.sin(turn) * far, at.y, MIDDLE.z + Math.cos(turn) * far);
  camera.rotation.set(Math.max(aim, tip), turn, 0, "YXZ");
}
