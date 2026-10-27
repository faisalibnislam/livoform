"use client";

import { useState } from "react";

/**
 * Who is answering, as the live form's limits see it: the signed ticket its
 * page was rendered with (src/lib/visitorTicket.ts), which Convex counts by
 * address, and the random id this browser keeps, used where there is no
 * ticket (development, or before tickets were sent).
 */

const DEVICE_KEY = "fk.device";
let pageDevice: string | undefined;
let ticket: string | undefined;

export function deviceId() {
  try {
    let id = window.localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    try {
      pageDevice ??= crypto.randomUUID();
      return pageDevice;
    } catch {
      return undefined;
    }
  }
}

/** What every live-form call sends about who is calling. */
export function who(): { deviceId?: string; ticket?: string } {
  return { deviceId: deviceId(), ...(ticket ? { ticket } : {}) };
}

/** Rendered by the form's page with the ticket it signed; keeps it for `who()`. */
export function VisitorTicket({ value }: { value: string | null }) {
  useState(() => {
    if (value) ticket = value;
    return null;
  });
  return null;
}
