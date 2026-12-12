import { serverApi } from "@/services/serverApi";

export async function getGiftCardsServer() {
  try {
    const { data: response } = await serverApi.get(
      "/couponCode/get-all-giftCard",
      { params: { module: "hotel", isActive: true } },
    );

    if (response?.success === false) {
      throw new Error(response?.message || "Unable to load gift cards.");
    }

    const coupons =
      response?.data?.coupons ??
      response?.coupons ??
      (Array.isArray(response?.data) ? response.data : null);

    if (!Array.isArray(coupons)) return [];

    const now = Date.now();
    return coupons.filter((coupon) =>
      coupon && coupon.isActive !== false &&
      [coupon.validity?.endDate, coupon.expiresAt].every(
        (date) => date == null || new Date(date).getTime() >= now,
      ),
    );
  } catch (error) {
    console.warn(
      "Gift card offers could not be loaded:",
      error?.message || error,
    );
    return [];
  }
}
