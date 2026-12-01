import { parseLicences, type LicenceRow } from '../../core/licences';
// Build-time import, so the game makes no network request at runtime.
import licencesMd from '../../../public/assets/LICENSES.md?raw';

/** Licence rows parsed once from public/assets/LICENSES.md. */
export function creditsRows(md: string = licencesMd): LicenceRow[] {
  return parseLicences(md);
}
