/**
 * Multi-player Input Controller supporting Charged Heavy Attacks (hold Space/Enter),
 * Perfect Dodge (Shift), MP Skills (F/L), High-Five (V), and Co-op Bond Ult (C).
 */
export interface PlayerInput {
  dx: number;
  dz: number;
  attackPressed: boolean;
  attackHeld: boolean;
  attackReleased: boolean;
  skillPressed: boolean;
  dashPressed: boolean;
  interactPressed: boolean;
  cycleWeaponPressed: boolean;
  snackPressed: boolean;
  highFivePressed: boolean;
  coopUltPressed: boolean;
}

export type PlayerControl = PlayerInput;

export class InputManager {
  private keysDown = new Set<string>();
  private keysJustPressed = new Set<string>();
  private keysJustReleased = new Set<string>();

  // Virtual touch controls for mobile / tablet browsers
  private vStickX = 0;
  private vStickZ = 0;
  private vAttackHeld = false;
  private vAttackJustPressed = false;
  private vAttackJustReleased = false;
  private vPressed = new Set<string>();

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keysDown.has(code)) {
      this.keysJustPressed.add(code);
    }
    this.keysDown.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (this.keysDown.has(e.code)) {
      this.keysJustReleased.add(e.code);
    }
    this.keysDown.delete(e.code);
  };

  private onBlur = (): void => {
    this.keysDown.clear();
    this.keysJustPressed.clear();
    this.keysJustReleased.clear();
    this.vStickX = 0;
    this.vStickZ = 0;
    this.vAttackHeld = false;
    this.vAttackJustPressed = false;
    this.vAttackJustReleased = false;
    this.vPressed.clear();
  };

  public setVirtualStick(dx: number, dz: number): void {
    this.vStickX = dx;
    this.vStickZ = dz;
  }

  public setVirtualAttack(held: boolean): void {
    if (held && !this.vAttackHeld) this.vAttackJustPressed = true;
    if (!held && this.vAttackHeld) this.vAttackJustReleased = true;
    this.vAttackHeld = held;
  }

  public triggerVirtualAction(action: 'dash' | 'skill' | 'interact' | 'snack' | 'highfive' | 'ult'): void {
    this.vPressed.add(action);
  }

  public wasPressed(code: string): boolean {
    return this.keysJustPressed.has(code);
  }

  public wasReleased(code: string): boolean {
    return this.keysJustReleased.has(code);
  }

  public isDown(code: string): boolean {
    return this.keysDown.has(code);
  }

  public endFrame(): void {
    this.keysJustPressed.clear();
    this.keysJustReleased.clear();
    this.vAttackJustPressed = false;
    this.vAttackJustReleased = false;
    this.vPressed.clear();
  }

  public getPlayerInput(playerId: 1 | 2, coopActive: boolean): PlayerInput {
    let dx = 0;
    let dz = 0;

    if (playerId === 1) {
      if (this.isDown('KeyA') || (!coopActive && this.isDown('ArrowLeft'))) dx -= 1;
      if (this.isDown('KeyD') || (!coopActive && this.isDown('ArrowRight'))) dx += 1;
      if (this.isDown('KeyW') || (!coopActive && this.isDown('ArrowUp'))) dz -= 1;
      if (this.isDown('KeyS') || (!coopActive && this.isDown('ArrowDown'))) dz += 1;

      if (Math.abs(this.vStickX) > 0.05 || Math.abs(this.vStickZ) > 0.05) {
        dx = this.vStickX;
        dz = this.vStickZ;
      }

      const atkKeys = coopActive ? ['Space', 'KeyJ'] : ['Space', 'KeyJ', 'KeyZ'];
      return {
        dx,
        dz,
        attackPressed: atkKeys.some((k) => this.wasPressed(k)) || this.vAttackJustPressed,
        attackHeld: atkKeys.some((k) => this.isDown(k)) || this.vAttackHeld,
        attackReleased: atkKeys.some((k) => this.wasReleased(k)) || this.vAttackJustReleased,
        skillPressed: this.wasPressed('KeyF') || this.wasPressed('KeyX') || this.vPressed.has('skill'),
        dashPressed: this.wasPressed('ShiftLeft') || this.wasPressed('KeyK') || this.vPressed.has('dash'),
        interactPressed: this.wasPressed('KeyE') || (!coopActive && this.wasPressed('Enter')) || this.vPressed.has('interact'),
        cycleWeaponPressed: this.wasPressed('KeyQ') || this.wasPressed('Tab'),
        snackPressed: this.wasPressed('KeyR') || this.vPressed.has('snack'),
        highFivePressed: this.wasPressed('KeyV') || this.vPressed.has('highfive'),
        coopUltPressed: this.wasPressed('KeyC') || this.vPressed.has('ult'),
      };
    }

    if (this.isDown('ArrowLeft')) dx -= 1;
    if (this.isDown('ArrowRight')) dx += 1;
    if (this.isDown('ArrowUp')) dz -= 1;
    if (this.isDown('ArrowDown')) dz += 1;

    const p2Atk = ['Enter', 'Slash'];
    return {
      dx,
      dz,
      attackPressed: p2Atk.some((k) => this.wasPressed(k)),
      attackHeld: p2Atk.some((k) => this.isDown(k)),
      attackReleased: p2Atk.some((k) => this.wasReleased(k)),
      skillPressed: this.wasPressed('Semicolon') || this.wasPressed('KeyL'),
      dashPressed: this.wasPressed('ShiftRight'),
      interactPressed: this.wasPressed('Quote') || this.wasPressed('Backslash'),
      cycleWeaponPressed: this.wasPressed('Period') || this.wasPressed('Comma'),
      snackPressed: this.wasPressed('BracketLeft'),
      highFivePressed: this.wasPressed('KeyV') || this.wasPressed('BracketRight'),
      coopUltPressed: this.wasPressed('KeyC') || this.wasPressed('KeyP'),
    };
  }
}
