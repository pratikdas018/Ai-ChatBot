// User document shape stored in Firestore.
export interface UserModel {
  id: string;
  email: string;
  name: string;
  image: string | null;
  provider: "google";
  createdAt: number;
  lastLoginAt: number;
}
