// Why this matters:
// This is your contract
// Codegen reads this file and generates native code

import { TurboModule, TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  openCamera(): Promise<string>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('CameraModule');