import {WordId} from "./WordData"

/**
 * The one place that says where everything is. To support another room, add a RoomPlacement
 * for it and point ACTIVE_ROOM at it; nothing else holds a position.
 *
 * Lens world coordinates in centimetres: the start position is (0, 0, 0) at eye height,
 * +X is right and -Z is ahead.
 */

export type CardSide = "above" | "left" | "right"

export interface ObjectPlacement {
  id: WordId
  /** The point the user looks at. */
  anchor: vec3
  /** How far from the anchor, in cm, still counts as looking at the object. */
  lookRadius: number
  /** Which side of the object the card opens on, as the user sees it. */
  cardSide: CardSide
  /** Distance in cm from the anchor to the object's edge on that side, so the card clears it. */
  edge: number
  /** Extra shift of the card in cm, right and up as the user sees it. */
  cardOffset: vec2
  /** Distance from the user's eyes to the card in cm. The brief asks for about 110; a little more
   * where the card would otherwise touch the edge of the view. */
  cardDistance: number
  /** Where the dot sits next to the anchor, in cm right and up as the user sees it. */
  dotOffset: vec2
  /** Only for things the room lacks: where our own model stands and its turn in degrees. */
  standIn?: {position: vec3; yaw: number}
}

export interface RoomPlacement {
  name: string
  objects: readonly ObjectPlacement[]
}

/**
 * Lens Studio's "Colorful Home" preview room. Measured from the room's own meshes, then checked
 * in the preview. Floor: y = -134. Dining table top: y = -61. Counter top: y = -45.5.
 */
const COLORFUL_HOME: RoomPlacement = {
  name: "Colorful Home",
  objects: [
    {
      // The room's shell chair on the near side of the dining table.
      id: "chair",
      anchor: new vec3(30, -68, -285),
      lookRadius: 40,
      cardSide: "above",
      edge: 16,
      cardOffset: new vec2(6, 0),
      cardDistance: 120,
      dotOffset: new vec2(16, 4)
    },
    {
      // The room's wooden dining table.
      id: "table",
      anchor: new vec3(-70, -61, -345),
      lookRadius: 60,
      cardSide: "above",
      edge: 2,
      cardOffset: new vec2(-4, 0),
      cardDistance: 110,
      dotOffset: new vec2(0, 12)
    },
    {
      // Our cat, on the floor in front of the living room.
      id: "cat",
      anchor: new vec3(-95, -112, -235),
      lookRadius: 30,
      cardSide: "above",
      edge: 15,
      cardOffset: new vec2(4, 0),
      cardDistance: 120,
      dotOffset: new vec2(24, 6),
      standIn: {position: new vec3(-95, -134, -235), yaw: 30}
    },
    {
      // Our door, against the pillar between the windows. The room's own doors are walled off here.
      // The anchor is the middle of the door. A 40 cm card beside a door is wider than the view,
      // so the card hangs in front of the door's upper half; the lower half and the handle stay free.
      id: "door",
      anchor: new vec3(200, -32, -325),
      lookRadius: 75,
      cardSide: "above",
      edge: 12,
      cardOffset: new vec2(0, 0),
      cardDistance: 140,
      dotOffset: new vec2(-52, 0),
      standIn: {position: new vec3(200, -134, -325), yaw: -49.5}
    },
    {
      // Our phone, lying on the kitchen counter.
      id: "phone",
      anchor: new vec3(88, -45, -38),
      lookRadius: 16,
      cardSide: "above",
      edge: 3,
      cardOffset: new vec2(4, 0),
      cardDistance: 110,
      dotOffset: new vec2(9, 2),
      standIn: {position: new vec3(88, -45.4, -38), yaw: -55}
    }
  ]
}

export const ACTIVE_ROOM: RoomPlacement = COLORFUL_HOME

/** Half the SPECS view (32 x 37 degrees) less a small margin, so a card is fully in view while its object is centred. */
const HALF_VIEW_WIDTH = 15.7
const HALF_VIEW_HEIGHT = 18
/** Gap between the object's edge and the card, in cm at the card's distance. */
const CARD_GAP = 1.5

/** Moves a point right and up as seen from the eye when looking straight at it. */
export function offsetFromEye(eye: vec3, point: vec3, offset: vec2): vec3 {
  const forward = point.sub(eye).normalize()
  const right = forward.cross(vec3.up()).normalize()
  const up = right.cross(forward)
  return point.add(right.uniformScale(offset.x)).add(up.uniformScale(offset.y))
}

/** World position for an object's card, seen from the given eye position. */
export function cardPosition(eye: vec3, place: ObjectPlacement, cardSize: vec2): vec3 {
  const toObject = place.anchor.sub(eye)
  const distance = Math.max(toObject.length, 1)
  const edge = (place.edge * place.cardDistance) / distance
  let x = place.cardOffset.x
  let y = place.cardOffset.y
  if (place.cardSide === "above") {
    y += edge + CARD_GAP + cardSize.y / 2
  } else {
    const shift = edge + CARD_GAP + cardSize.x / 2
    x += place.cardSide === "right" ? shift : -shift
  }
  const maxX = place.cardDistance * Math.tan(HALF_VIEW_WIDTH * MathUtils.DegToRad) - cardSize.x / 2
  const maxY = place.cardDistance * Math.tan(HALF_VIEW_HEIGHT * MathUtils.DegToRad) - cardSize.y / 2
  const offset = new vec2(MathUtils.clamp(x, -maxX, maxX), MathUtils.clamp(y, -maxY, maxY))
  const onLine = eye.add(toObject.uniformScale(place.cardDistance / distance))
  return offsetFromEye(eye, onLine, offset)
}
