"use client";
import ImageWithFallback from "@/components/common/ImageWithFallback";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Package,
  Image as ImageIcon,
  LoaderCircle,
  AlertCircle,
  LogOut,
  X,
  Phone,
  SquareCheck,
  Layers,
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import ConfirmationModal from "@/components/common/ConfirmationModal";
import WeeklyScheduleModal from "@/components/common/WeeklyScheduleModal";

interface PickupItem {
  _id: string;
  name: string;
  collectionStatus: "available" | "collected";
  photo?: PickupPhoto | null;
}

interface PickupPhoto {
  path: string;
  filename: string;
}

interface CollectionResult {
  itemCount: number;
  amount: number;
  remainingItems: number;
  bookingStatus: string;
  collectedItems: {
    id: string;
    name: string;
  }[];
}

interface StoreDetails {
  _id: string;
  name: string;
  address?: string;
  addressLink?: string;
  image?: {
    path?: string;
  } | null;
  contactNumber?: string;
  isOpen?: boolean;
  timings?: string;
  weeklyTimings?: Record<
    string,
    {
      isClosed: boolean;
      openTime?: string;
      closeTime?: string;
    }
  >;
}

type CollectionSummary = {
  itemCount: number;
  pricePerBox: number;
  amount: number;
  items: PickupItem[];
  bookingStatus: "confirmed" | "completed";
};

export default function PickerCollectionPage() {
  const [bookingId, setBookingId] = useState("");
  const [sessionToken, setSessionToken] = useState("");
  const [pickerName, setPickerName] = useState("Picker");
  const [collectorType, setCollectorType] = useState("picker");
  const [storeDetails, setStoreDetails] = useState<StoreDetails | null>(null);
  const [storeLoading, setStoreLoading] = useState(true);
  const [storeError, setStoreError] = useState("");
  const [items, setItems] = useState<PickupItem[]>([]);
  const [photos, setPhotos] = useState<PickupPhoto[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [collectionSummary, setCollectionSummary] =
    useState<CollectionSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [loading, setLoading] = useState(true);
  const [collecting, setCollecting] = useState(false);
  const [showConfirmPopup, setShowConfirmPopup] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [scheduleVisible, setScheduleVisible] = useState(false);
  const [previewImage, setPreviewImage] = useState<{
    src: string;
    alt: string;
  } | null>(null);

  const [error, setError] = useState("");
  const [collectionResult, setCollectionResult] =
    useState<CollectionResult | null>(null);

  useEffect(() => {
    const storedBookingId = sessionStorage.getItem("pickMeLaterBookingId");
    const storedToken = sessionStorage.getItem("pickMeLaterSessionToken");
    const storedItems = sessionStorage.getItem("pickMeLaterItems");
    const storedPhotos = sessionStorage.getItem("pickMeLaterItemPhotos");
    const storedPickerName = sessionStorage.getItem("pickMeLaterPickerName");
    const storedCollectorType = sessionStorage.getItem(
      "pickMeLaterCollectorType",
    );

    if (!storedBookingId || !storedToken || !storedItems) {
      setError("Picker session not found. Please open your pickup link again.");
      setLoading(false);
      return;
    }

    try {
      setBookingId(storedBookingId);
      setSessionToken(storedToken);
      setPickerName(storedPickerName || "Picker");
      setCollectorType(storedCollectorType || "picker");
      setItems(JSON.parse(storedItems));
      setPhotos(storedPhotos ? JSON.parse(storedPhotos) : []);
    } catch {
      setError("Unable to load booking details. Please verify again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const storeId = sessionStorage.getItem("pickMeLaterStoreId");

    if (!storeId) {
      setStoreError("Store ID is missing from the verified pickup session.");
      setStoreLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchStoreDetails = async () => {
      try {
        setStoreLoading(true);
        setStoreError("");

        const response = await fetch(
          `${API_BASE_URL}/api/public/stores/${encodeURIComponent(storeId)}`,
          { signal: controller.signal },
        );

        const result = await response.json();

        if (!response.ok || !result.success || !result.data?._id) {
          throw new Error(
            result.message || `Store API failed (${response.status}).`,
          );
        }

        setStoreDetails(result.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        console.error("Store details loading failed:", {
          storeId,
          error: err,
        });

        setStoreError(
          err instanceof Error ? err.message : "Unable to load store details.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setStoreLoading(false);
        }
      }
    };

    fetchStoreDetails();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (
      !bookingId ||
      !sessionToken ||
      collectionResult?.bookingStatus === "completed"
    ) {
      return;
    }

    const controller = new AbortController();

    const fetchCollectionSummary = async () => {
      try {
        setSummaryLoading(true);
        setSummaryError("");

        const response = await fetch(
          `${API_BASE_URL}/api/bookings/pick-me-later/${bookingId}/summary`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${sessionToken}`,
            },
            body: JSON.stringify({ itemIds: selectedIds }),
            signal: controller.signal,
          },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load collection summary.",
          );
        }

        setCollectionSummary(result.data);

        // Always use the latest item statuses from the database.
        setItems(result.data.items);

        sessionStorage.setItem(
          "pickMeLaterItems",
          JSON.stringify(result.data.items),
        );
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;

        setCollectionSummary(null);
        setSummaryError(
          error instanceof Error
            ? error.message
            : "Unable to load collection summary.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setSummaryLoading(false);
        }
      }
    };

    fetchCollectionSummary();

    return () => controller.abort();
  }, [bookingId, sessionToken, selectedIds, collectionResult?.bookingStatus]);

  const availableItems = items.filter(
    (item) => item.collectionStatus === "available",
  );

  const toggleItem = (itemId: string) => {
    if (bookingCompleted) return;

    setSelectedIds((current) =>
      current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId],
    );
  };

  const toggleAll = () => {
    if (bookingCompleted) return;

    if (selectedIds.length === availableItems.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(availableItems.map((item) => item._id));
    }
  };

  const handleCollect = () => {
    if (bookingCompleted || !selectedIds.length || collecting) return;

    setShowConfirmPopup(true);
  };

  const handleConfirmCollection = async () => {
    if (bookingCompleted || !selectedIds.length || collecting) return;

    setShowConfirmPopup(false);
    setCollecting(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/bookings/pick-me-later/${encodeURIComponent(bookingId)}/collect`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({ itemIds: selectedIds }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to collect selected items.");
      }

      const data = result.data as CollectionResult;
      setCollectionResult(data);

      setItems((current) =>
        current.map((item) =>
          selectedIds.includes(item._id)
            ? { ...item, collectionStatus: "collected" }
            : item,
        ),
      );

      setSelectedIds([]);
      setShowSuccessPopup(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Collection failed. Please try again.",
      );
    } finally {
      setCollecting(false);
    }
  };

  const handleExit = () => {
    sessionStorage.removeItem("pickMeLaterBookingId");
    sessionStorage.removeItem("pickMeLaterSessionToken");
    sessionStorage.removeItem("pickMeLaterStoreId");
    sessionStorage.removeItem("pickMeLaterItems");
    sessionStorage.removeItem("pickMeLaterItemPhotos");
    sessionStorage.removeItem("pickMeLaterPickerName");
    sessionStorage.removeItem("pickMeLaterPickerSerialNumber");
    window.location.href = "/";
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F8FA]">
        <LoaderCircle className="animate-spin text-[#00BFA5]" size={36} />
      </main>
    );
  }

  if (error && !bookingId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F8FA] px-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-lg">
          <AlertCircle className="mx-auto text-red-500" size={38} />
          <h1 className="mt-4 text-xl font-bold text-[#142D46]">
            Pickup Session Unavailable
          </h1>
          <p className="mt-2 text-sm text-[#7B8798]">{error}</p>
          <button
            onClick={handleExit}
            className="mt-6 rounded-xl bg-[#142D46] px-6 py-3 font-semibold text-white"
          >
            Back to Home
          </button>
        </div>
      </main>
    );
  }

  const bookingCompleted =
    collectionSummary?.bookingStatus === "completed" ||
    collectionResult?.bookingStatus === "completed";

  const allCollected =
    bookingCompleted || (items.length > 0 && availableItems.length === 0);

  return (
    <main className="min-h-screen bg-[#F4F9F8] px-4 py-6 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        {/* Store Navbar */}
        {/* Store Navbar */}
        <header className="mb-5 rounded-2xl border border-[#E3EDEB] bg-white px-4 py-3 shadow-sm sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            {/* NexonPod Branding */}
            <div className="flex shrink-0 items-center justify-between sm:w-[150px] sm:justify-center sm:border-r sm:border-[#E3EDEB] sm:pr-5">
              <ImageWithFallback
                src="/landingpagelogo.png"
                alt="NexonPod"
                className="h-9 w-auto max-w-[145px] object-contain"
              />

              {/* Mobile Status */}
              {!storeLoading && storeDetails && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold sm:hidden ${
                    storeDetails.isOpen
                      ? "bg-[#E5F8EC] text-[#16834A]"
                      : "bg-[#FCEAEA] text-[#C14444]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      storeDetails.isOpen ? "bg-[#16A34A]" : "bg-[#DC4545]"
                    }`}
                  />
                  {storeDetails.isOpen ? "Open" : "Closed"}
                </span>
              )}
            </div>

            {/* Store Details */}
            <div className="flex min-w-0 flex-1 items-center gap-3 border-t border-[#E3EDEB] pt-3 sm:border-0 sm:pt-0">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#EAF8F6]">
                {storeDetails?.image?.path ? (
                  <ImageWithFallback
                    src={`${API_BASE_URL}${storeDetails.image.path}`}
                    alt={storeDetails.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-lg font-bold text-[#079D98]">
                    {storeDetails?.name?.charAt(0)?.toUpperCase() || "S"}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-extrabold text-[#123D4A] sm:text-base">
                  {storeLoading
                    ? "Loading store..."
                    : storeDetails?.name || "Store details unavailable"}
                </h2>

                {storeDetails?.contactNumber && (
                  <a
                    href={`tel:${storeDetails.contactNumber}`}
                    className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#079D98]"
                  >
                    <Phone size={12} />
                    {storeDetails.contactNumber}
                  </a>
                )}

                {storeDetails?.address && (
                  <p className="mt-1 line-clamp-2 text-xs leading-4 text-[#60717F]">
                    {storeDetails.address}
                  </p>
                )}

                {storeDetails?.weeklyTimings && (
                  <button
                    type="button"
                    onClick={() => setScheduleVisible(true)}
                    className="mt-1 text-xs font-semibold text-[#079D98] hover:underline"
                  >
                    View weekly schedule
                  </button>
                )}
              </div>
            </div>

            {/* Desktop Status */}
            {!storeLoading && storeDetails && (
              <span
                className={`hidden shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold sm:inline-flex ${
                  storeDetails.isOpen
                    ? "bg-[#E5F8EC] text-[#16834A]"
                    : "bg-[#FCEAEA] text-[#C14444]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    storeDetails.isOpen ? "bg-[#16A34A]" : "bg-[#DC4545]"
                  }`}
                />
                {storeDetails.isOpen ? "Open" : "Closed"}
              </span>
            )}
          </div>
        </header>

        {/* Pickup Details Heading */}
        <div className="flex items-center justify-between gap-3">
          <div className="border-l-[5px] border-[#079D98] pl-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#168B78]">
              NexonPod · Pick Me Later
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-[#123D4A]">
              Pickup Details
            </h1>
          </div>

          <button
            onClick={handleExit}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-[#DCE8E7] bg-white px-4 py-3 text-sm font-bold text-[#123D4A] transition hover:border-[#079D98]"
          >
            <LogOut size={17} className="text-[#079D98]" />
            Exit
          </button>
        </div>

        {/* Verified Picker */}
        <section className="mt-5 flex items-center gap-4 rounded-2xl border border-[#A9DED5] bg-[#E3F8F4] px-5 py-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#C8F0E8] text-[#078B78]">
            <CheckCircle2 size={27} />
          </div>

          <div>
            <p className="text-sm font-semibold text-[#60717F]">
              {collectorType === "customer"
                ? "Verified customer"
                : "Verified picker"}
            </p>
            <p className="text-lg font-extrabold text-[#123D4A]">
              {pickerName}
            </p>
          </div>
        </section>

        <section className="mt-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DDF5F0] text-[#078B78]">
                <Layers size={23} />
              </span>

              <div className="min-w-0">
                <h2 className="text-lg font-extrabold text-[#123D4A]">
                  Items for Collection
                </h2>
                <p className="mt-1 text-sm text-[#70858A]">
                  Select one, multiple or all available item types.
                </p>
              </div>
            </div>

            {availableItems.length > 0 && (
              <button
                type="button"
                onClick={toggleAll}
                className="flex shrink-0 items-center gap-2 rounded-xl bg-[#DDF5F0] px-3 py-2.5 text-sm font-bold text-[#078B78] transition hover:bg-[#C8EEE6]"
              >
                <SquareCheck size={19} />
                {selectedIds.length === availableItems.length
                  ? "Clear"
                  : "Select All"}
              </button>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {items.map((item, index) => {
              const isAvailable = item.collectionStatus === "available";
              const isSelected = selectedIds.includes(item._id);
              const itemPhoto = item.photo || photos[index] || null;

              return (
                <button
                  key={item._id}
                  type="button"
                  disabled={collecting}
                  onClick={(event) => {
                    const target = event.target as HTMLElement;

                    if (
                      target.closest("[data-image-preview]") &&
                      itemPhoto?.path
                    ) {
                      setPreviewImage({
                        src: `${API_BASE_URL}${itemPhoto.path}`,
                        alt: item.name,
                      });
                      return;
                    }

                    if (isAvailable) {
                      toggleItem(item._id);
                    }
                  }}
                  className={`flex min-h-[68px] w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition sm:px-4 ${
                    !isAvailable
                      ? "border-[#DDE3E5] bg-[#EEF1F2]"
                      : isSelected
                        ? "border-[#079D98] bg-[#E3F8F4]"
                        : "border-[#DCE8E7] bg-white hover:border-[#9BDDCF]"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      !isAvailable
                        ? "border-transparent bg-transparent"
                        : isSelected
                          ? "border-2 border-[#079D98] bg-[#079D98] text-white"
                          : "border-2 border-[#AAB9BE] bg-white"
                    }`}
                  >
                    {isAvailable && isSelected && (
                      <SquareCheck size={19} strokeWidth={2.5} />
                    )}
                  </span>

                  <div
                    data-image-preview
                    className="h-12 w-16 shrink-0 cursor-zoom-in overflow-hidden rounded-lg border border-[#E1E9ED] bg-white"
                  >
                    {itemPhoto?.path ? (
                      <ImageWithFallback
                        src={`${API_BASE_URL}${itemPhoto.path}`}
                        alt={item.name}
                        className="h-full w-full rounded-lg object-contain"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-[#EAF8F6] text-[#079D98]">
                        <Package size={22} />
                      </div>
                    )}
                  </div>

                  <p className="min-w-0 flex-1 break-words font-bold text-[#123D4A]">
                    {item.name}
                  </p>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                      !isAvailable
                        ? "bg-[#DDE3E5] text-[#526477]"
                        : isSelected
                          ? "bg-[#079D98] text-white"
                          : "bg-[#F0F3F5] text-[#526477]"
                    }`}
                  >
                    {!isAvailable
                      ? "Collected"
                      : isSelected
                        ? "Selected"
                        : "Available"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <section className="mt-6 rounded-2xl border border-[#A9DED5] bg-[#E3F8F4] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C8F0E8] text-[#078B78]">
              <Package size={22} />
            </div>
            <h3 className="text-lg font-extrabold text-[#123D4A]">
              Collection Summary
            </h3>
          </div>

          {summaryLoading ? (
            <p className="mt-4 text-sm text-[#60717F]">Updating summary...</p>
          ) : summaryError ? (
            <p className="mt-4 text-sm text-red-600">{summaryError}</p>
          ) : collectionSummary ? (
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#526477]">
                  Selected boxes
                </span>
                <span className="font-bold text-[#123D4A]">
                  {collectionSummary.itemCount}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#526477]">
                  Price per box
                </span>
                <span className="font-bold text-[#123D4A]">
                  ₹{collectionSummary.pricePerBox}
                </span>
              </div>

              <div className="border-t border-[#A9DED5] pt-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-extrabold text-[#123D4A]">
                    Payable amount
                  </span>
                  <span className="text-2xl font-extrabold text-[#078B78]">
                    ₹{collectionSummary.amount}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#60717F]">
              Select available items to view the collection amount.
            </p>
          )}
        </section>

        {collectionResult && (
          <section className="mt-6 rounded-2xl border border-[#B8EDE3] bg-white p-5">
            <div className="flex items-center gap-2 text-[#168B78]">
              <CheckCircle2 size={22} />
              <h2 className="font-bold">Collection Recorded</h2>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F3F8F8] p-3">
                <p className="text-xs text-[#7B8798]">Item types collected</p>
                <p className="mt-1 text-xl font-extrabold text-[#142D46]">
                  {collectionResult.itemCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#F3F8F8] p-3">
                <p className="text-xs text-[#7B8798]">Amount</p>
                <p className="mt-1 text-xl font-extrabold text-[#142D46]">
                  ₹{collectionResult.amount}
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm text-[#60717F]">
              Remaining item types: {collectionResult.remainingItems}
            </p>
            {collectionResult.bookingStatus === "completed" && (
              <p className="mt-3 rounded-xl bg-[#E4F7F3] p-3 text-sm font-semibold text-[#16836F]">
                All items have been collected. This booking is complete.
              </p>
            )}
          </section>
        )}

        {allCollected && !collectionResult && (
          <div className="mt-6 rounded-2xl bg-[#E4F7F3] p-5 text-center text-sm font-semibold text-[#16836F]">
            All items have already been collected please exit.
          </div>
        )}

        {availableItems.length > 0 && (
          <div className="sticky bottom-4 mt-7">
            <button
              onClick={handleCollect}
              disabled={selectedIds.length === 0 || collecting}
              className="flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[#079D98] px-5 py-4 text-base font-extrabold text-white shadow-[0_8px_24px_rgba(7,157,152,0.25)] transition hover:bg-[#078B86] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {collecting ? (
                <>
                  <LoaderCircle className="animate-spin" size={20} />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle2 size={21} />
                  Confirm Collection ({selectedIds.length})
                </>
              )}
            </button>
          </div>
        )}

        {showConfirmPopup && (
          <ConfirmationModal
            title="Confirm Collection"
            description="Are you sure you want to collect the selected items?"
            confirmLabel="Yes, Collect"
            cancelLabel="No, Cancel"
            onConfirm={handleConfirmCollection}
            onCancel={() => setShowConfirmPopup(false)}
            closeOnBackdrop={true}
            isLoading={collecting}
            confirmLoadingLabel="Processing..."
          />
        )}

        {previewImage && (
          <div
            className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setPreviewImage(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Image preview"
              className="relative flex max-h-[78vh] w-full max-w-xl items-center justify-center"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="Close image preview"
                className="absolute -right-1 -top-10 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#142D46] shadow-lg transition hover:bg-gray-200 sm:right-0"
              >
                <X size={22} />
              </button>

              <ImageWithFallback
                src={previewImage.src}
                alt={previewImage.alt}
                className="max-h-[70vh] max-w-full rounded-xl object-contain"
              />
            </div>
          </div>
        )}

        {showSuccessPopup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#E4F7F3]">
                <CheckCircle2 size={42} className="text-[#00A990]" />
              </div>

              <h2 className="mt-5 text-2xl font-extrabold text-[#142D46]">
                Collection Successful!
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#718096]">
                Dear store owner please confirm the payment is successfull and
                handover the item showed by the user for the selected item/s.
              </p>

              <button
                onClick={() => setShowSuccessPopup(false)}
                className="mt-7 w-full rounded-xl bg-[#142D46] px-5 py-3.5 font-bold text-white transition hover:bg-[#1C405E]"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {scheduleVisible && storeDetails && (
          <WeeklyScheduleModal
            storeName={storeDetails.name}
            weeklyTimings={storeDetails.weeklyTimings}
            onClose={() => setScheduleVisible(false)}
          />
        )}
        
        <p className="mt-8 pb-5 text-center text-xs text-[#9AA6B2]">
          NexonPod · Secure Item Collection
        </p>
      </div>
    </main>
  );
}
