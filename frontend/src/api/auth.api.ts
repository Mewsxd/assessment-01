
import api from "./client";
import type { AuthResponse } from "../types";

export const loginApi = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  const response = await api.post("/auth/login", {
    email,
    password,
  });

  return response.data.data;
};
