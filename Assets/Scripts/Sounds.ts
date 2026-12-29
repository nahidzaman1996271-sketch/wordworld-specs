import {WordId} from "./WordData"

/** Volumes from 0 to 1. The three soft sounds are also quiet in their files. */
const WORD_VOLUME = 0.9
const EFFECT_VOLUME = 0.6
const CUE_VOLUME = 0.8

/** Plays the German recordings and the three soft sounds. The only script that touches audio. */
@component
export class Sounds extends BaseScriptComponent {
  @ui.group_start("German recordings, without der / die / das")
  @input
  chair!: AudioTrackAsset

  @input
  table!: AudioTrackAsset

  @input
  cat!: AudioTrackAsset

  @input
  door!: AudioTrackAsset

  @input
  phone!: AudioTrackAsset
  @ui.group_end
  @ui.group_start("Soft sounds, made by tools/make_sounds.py")
  @input
  right!: AudioTrackAsset

  @input
  neutral!: AudioTrackAsset

  @input
  nextWord!: AudioTrackAsset
  @ui.group_end
  @ui.group_start("Players")
  @input
  wordPlayer!: AudioComponent

  @input
  effectPlayer!: AudioComponent

  @input
  @hint("Moves to the object to practise next, so the sound comes from there")
  cuePlayer!: AudioComponent
  @ui.group_end

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      this.wordPlayer.playbackMode = Audio.PlaybackMode.LowLatency
      this.effectPlayer.playbackMode = Audio.PlaybackMode.LowLatency
      // Direction only. Loudness does not fall with distance, or far objects could not be heard.
      this.cuePlayer.spatialAudio.enabled = true
      this.cuePlayer.spatialAudio.positionEffect.enabled = true
      this.cuePlayer.spatialAudio.distanceEffect.enabled = false
    })
  }

  recording(id: WordId): AudioTrackAsset {
    const recordings: Record<WordId, AudioTrackAsset> = {
      chair: this.chair,
      table: this.table,
      cat: this.cat,
      door: this.door,
      phone: this.phone
    }
    return recordings[id]
  }

  playWord(id: WordId): void {
    this.play(this.wordPlayer, this.recording(id), WORD_VOLUME)
  }

  playRight(): void {
    this.play(this.effectPlayer, this.right, EFFECT_VOLUME)
  }

  playNeutral(): void {
    this.play(this.effectPlayer, this.neutral, EFFECT_VOLUME)
  }

  /** The gentle "over here" sound, heard from the given place in the room. */
  playCue(position: vec3): void {
    this.cuePlayer.getTransform().setWorldPosition(position)
    this.play(this.cuePlayer, this.nextWord, CUE_VOLUME)
  }

  private play(player: AudioComponent, track: AudioTrackAsset, volume: number): void {
    if (player.isPlaying()) {
      player.stop(false)
    }
    player.audioTrack = track
    player.volume = volume
    player.play(1)
  }
}
