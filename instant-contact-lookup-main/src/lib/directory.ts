export interface Contact {
  name: string;
  numbers: string[]; // normalised numbers
}

/**
 * Normalise a phone number: strip spaces, dashes, parentheses and a leading
 * "+". Keeps only digits so it can be used as a reliable map key.
 */
export function normalizeNumber(raw: string): string {
  return raw.replace(/[^\d]/g, "");
}

export type MutationResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

/**
 * Phone directory with two indexes kept in sync:
 *  - numberToName: normalised number -> contact name (forward / phone lookup)
 *  - nameToNumbers: name -> list of normalised numbers (reverse lookup)
 */
export class Directory {
  private numberToName = new Map<string, string>();
  private nameToNumbers = new Map<string, string[]>();

  /** Add a number to a contact (creates the contact if new). */
  add(name: string, rawNumber: string): MutationResult {
    const cleanName = name.trim();
    const number = normalizeNumber(rawNumber);
    if (!cleanName) return { ok: false, message: "Name is required." };
    if (!number) return { ok: false, message: "A valid phone number is required." };
    if (this.numberToName.has(number)) {
      return { ok: false, message: "Phone already exists." };
    }
    this.numberToName.set(number, cleanName);
    const list = this.nameToNumbers.get(cleanName) ?? [];
    list.push(number);
    this.nameToNumbers.set(cleanName, list);
    return { ok: true, message: "Contact Added." };
  }

  /** Look up a contact by any of its phone numbers. */
  searchByNumber(rawNumber: string): Contact | null {
    const number = normalizeNumber(rawNumber);
    const name = this.numberToName.get(number);
    if (!name) return null;
    return { name, numbers: [...(this.nameToNumbers.get(name) ?? [])] };
  }

  /** Reverse-lookup all numbers for a contact name. */
  searchByName(name: string): string[] | null {
    const list = this.nameToNumbers.get(name.trim());
    if (!list || list.length === 0) return null;
    return [...list];
  }

  /** Replace an existing number with a new one, keeping indexes in sync. */
  update(oldRaw: string, newRaw: string): MutationResult {
    const oldNumber = normalizeNumber(oldRaw);
    const newNumber = normalizeNumber(newRaw);
    if (!newNumber) return { ok: false, message: "A valid new number is required." };
    const name = this.numberToName.get(oldNumber);
    if (!name) return { ok: false, message: "No Contact" };
    if (this.numberToName.has(newNumber)) {
      return { ok: false, message: "Phone already exists." };
    }
    this.numberToName.delete(oldNumber);
    this.numberToName.set(newNumber, name);
    const list = this.nameToNumbers.get(name) ?? [];
    const idx = list.indexOf(oldNumber);
    if (idx !== -1) list[idx] = newNumber;
    else list.push(newNumber);
    this.nameToNumbers.set(name, list);
    return { ok: true, message: "Updated Successfully." };
  }

  /** Delete a single number; removes the contact when it has none left. */
  delete(rawNumber: string): MutationResult {
    const number = normalizeNumber(rawNumber);
    const name = this.numberToName.get(number);
    if (!name) return { ok: false, message: "No Contact" };
    this.numberToName.delete(number);
    const list = (this.nameToNumbers.get(name) ?? []).filter((n) => n !== number);
    if (list.length === 0) this.nameToNumbers.delete(name);
    else this.nameToNumbers.set(name, list);
    return { ok: true, message: "Deleted Successfully." };
  }

  /** All contacts, sorted by name. */
  all(): Contact[] {
    return [...this.nameToNumbers.entries()]
      .map(([name, numbers]) => ({ name, numbers: [...numbers] }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
}
