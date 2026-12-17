/** Client-safe account and participation response contracts. */
export interface ReviewSessionResponse {
  signedIn: boolean;
}
export interface WebinarRegistrationResponse {
  registered: boolean;
}
export interface WebinarRegistrationRequest {
  publicId: string;
}
