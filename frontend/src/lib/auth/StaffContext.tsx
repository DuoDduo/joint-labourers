"use client";

import { createContext, useContext } from "react";

import type { StaffUser } from "@/lib/auth/staff";

export const StaffContext = createContext<StaffUser | null>(null);
export const useStaff = () => useContext(StaffContext);
