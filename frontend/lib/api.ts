import axios, { AxiosError } from "axios";
import type {
  FormCreatePayload,
  FormDetail,
  FormListResponse,
  FormStatsResult,
  FormStatus,
  FormUpdatePayload,
  PublicForm,
  ResponseDetailResult,
  ResponseListResult,
  SubmitResponsePayload,
  SubmitResponseResult,
} from "@/types/form";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

export interface ApiFieldError {
  question_id: string;
  message: string;
}

export interface ParsedApiError {
  status: number;
  message: string;
  fieldErrors: ApiFieldError[];
}

interface FastApiErrorBody {
  detail?:
    | string
    | {
        message?: string;
        errors?: ApiFieldError[];
      }
    | Array<{ msg?: string }>;
}

export function parseApiError(error: unknown): ParsedApiError {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<FastApiErrorBody>;
    const status = axiosErr.response?.status ?? 0;
    const detail = axiosErr.response?.data?.detail;

    if (typeof detail === "string") {
      return { status, message: detail, fieldErrors: [] };
    }
    if (detail && !Array.isArray(detail) && typeof detail === "object") {
      return {
        status,
        message: detail.message || "Validation failed.",
        fieldErrors: Array.isArray(detail.errors) ? detail.errors : [],
      };
    }
    if (Array.isArray(detail) && detail.length > 0) {
      return {
        status,
        message: detail[0]?.msg || "Invalid request payload.",
        fieldErrors: [],
      };
    }
    if (axiosErr.code === "ERR_NETWORK") {
      return {
        status: 0,
        message: "Unable to reach the backend server. Please verify the API is running.",
        fieldErrors: [],
      };
    }
    return {
      status,
      message: axiosErr.message || "An unexpected error occurred.",
      fieldErrors: [],
    };
  }
  return {
    status: 0,
    message: error instanceof Error ? error.message : "An unexpected error occurred.",
    fieldErrors: [],
  };
}

export const formsApi = {
  async list(params?: { status?: FormStatus | "all"; search?: string }): Promise<FormListResponse> {
    const query: Record<string, string> = {};
    if (params?.status && params.status !== "all") {
      query.status = params.status;
    }
    if (params?.search?.trim()) {
      query.search = params.search.trim();
    }
    const { data } = await apiClient.get<FormListResponse>("/api/forms", { params: query });
    return data;
  },

  async get(id: string): Promise<FormDetail> {
    const { data } = await apiClient.get<FormDetail>(`/api/forms/${id}`);
    return data;
  },

  async create(payload: FormCreatePayload): Promise<FormDetail> {
    const { data } = await apiClient.post<FormDetail>("/api/forms", payload);
    return data;
  },

  async update(id: string, payload: FormUpdatePayload): Promise<FormDetail> {
    const { data } = await apiClient.put<FormDetail>(`/api/forms/${id}`, payload);
    return data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/api/forms/${id}`);
  },

  async duplicate(id: string): Promise<FormDetail> {
    const { data } = await apiClient.post<FormDetail>(`/api/forms/${id}/duplicate`);
    return data;
  },

  async publish(id: string): Promise<FormDetail> {
    const { data } = await apiClient.post<FormDetail>(`/api/forms/${id}/publish`);
    return data;
  },

  async unpublish(id: string): Promise<FormDetail> {
    const { data } = await apiClient.post<FormDetail>(`/api/forms/${id}/unpublish`);
    return data;
  },

  async getResponses(id: string): Promise<ResponseListResult> {
    const { data } = await apiClient.get<ResponseListResult>(`/api/forms/${id}/responses`);
    return data;
  },

  async getResponseDetail(responseId: string): Promise<ResponseDetailResult> {
    const { data } = await apiClient.get<ResponseDetailResult>(`/api/responses/${responseId}`);
    return data;
  },

  async getStats(id: string): Promise<FormStatsResult> {
    const { data } = await apiClient.get<FormStatsResult>(`/api/forms/${id}/stats`);
    return data;
  },
};

export const publicApi = {
  async getForm(slug: string): Promise<PublicForm> {
    const { data } = await apiClient.get<PublicForm>(`/api/public/${slug}`);
    return data;
  },

  async submitResponse(
    slug: string,
    payload: SubmitResponsePayload
  ): Promise<SubmitResponseResult> {
    const { data } = await apiClient.post<SubmitResponseResult>(
      `/api/public/${slug}/responses`,
      payload
    );
    return data;
  },
};
