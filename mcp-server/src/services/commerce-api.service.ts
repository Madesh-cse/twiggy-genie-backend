const COMMERCE_API_URL = process.env.COMMERCE_API_URL;

if (!COMMERCE_API_URL) {
  throw new Error("COMMERCE_API_URL is not configured");
}

// Create a custom error handling 
export class CommerceApiError extends Error {
  constructor(message: string, public readonly status: number,) {
    super(message);
    this.name = "CommerceApiError";
  }
}


export class CommerceApiClient {
// create a MCP client request  to a restarurnt API with Verfied Token
  constructor(private readonly token: string) {}
  private async request<T>( path: string,options: RequestInit = {},): Promise<T> {
    const response = await fetch(`${COMMERCE_API_URL}${path}`,{
        ...options,
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
          ...options.headers,
        },
      },
    );

    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        result?.message || "Commerce API request failed";
      throw new CommerceApiError(message, response.status);
    }
    return result as T;
  }

//  create a Stremable HTTP client request to restarunt API 
  get<T>(path: string): Promise<T> {
    return this.request<T>(path, {
      method: "GET",
    });
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>(path, {
      method: "DELETE",
    });
  }
}
