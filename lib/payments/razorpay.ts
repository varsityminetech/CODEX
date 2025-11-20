import Razorpay from "razorpay";

import { serverEnv } from "../env";

export const razorpayClient = new Razorpay({
  key_id: serverEnv.RAZORPAY_KEY_ID,
  key_secret: serverEnv.RAZORPAY_KEY_SECRET,
});
