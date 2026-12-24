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
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import ConfirmationModal from "@/components/common/ConfirmationModal";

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
    <main className="min-h-screen bg-[#F5F8FA] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#00A990]">
              NexonPod · Pick Me Later
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-[#142D46]">
              Pickup Details
            </h1>
          </div>
          <button
            onClick={handleExit}
            className="flex items-center gap-2 rounded-xl border border-[#E1E9ED] bg-white px-3 py-2 text-sm font-semibold text-[#526477]"
          >
            <LogOut size={16} />
            Exit
          </button>
        </header>

        <section className="mt-6 rounded-2xl border border-[#DCEFEA] bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E4F7F3] text-[#00A990]">
              <CheckCircle2 size={23} />
            </div>
            <div>
              <p className="text-xs text-[#7B8798]">
                {collectorType === "customer"
                  ? "Verified customer"
                  : "Verified picker"}
              </p>
              <p className="font-bold text-[#142D46]">{pickerName}</p>
            </div>
          </div>
        </section>

        {photos.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-3 flex items-center gap-2 font-bold text-[#142D46]">
              <ImageIcon size={19} />
              Booking Photos
            </h2>

            <div className="grid grid-cols-3 gap-3">
              {photos.map((photo, index) => {
                const imageUrl = `${API_BASE_URL}${photo.path}`;

                return (
                  <button
                    key={`${photo.filename}-${index}`}
                    type="button"
                    onClick={() =>
                      setPreviewImage({
                        src: imageUrl,
                        alt: `Booking item ${index + 1}`,
                      })
                    }
                    className="aspect-square overflow-hidden rounded-xl border border-[#E7EDF1] bg-white"
                  >
                    <ImageWithFallback
                      src={imageUrl}
                      alt={`Booking item ${index + 1}`}
                      className="h-full w-full object-cover transition duration-200 hover:scale-105"
                    />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="mt-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#142D46]">Items for Collection</h2>
              <p className="mt-1 text-sm text-[#7B8798]">
                Select one, multiple or all available item types.
              </p>
            </div>
            {availableItems.length > 0 && (
              <button
                onClick={toggleAll}
                className="shrink-0 text-sm font-bold text-[#00A990]"
              >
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
                  disabled={!isAvailable || collecting}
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

                    toggleItem(item._id);
                  }}
                  className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                    !isAvailable
                      ? "border-[#E7EDF1] bg-[#F0F3F5] opacity-70"
                      : isSelected
                        ? "border-[#00BFA5] bg-[#EAF9F5]"
                        : "border-[#E7EDF1] bg-white hover:border-[#9BDDCF]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      data-image-preview
                      className="h-16 w-16 shrink-0 cursor-zoom-in overflow-hidden rounded-xl border border-[#E7EDF1] bg-white"
                    >
                      {itemPhoto?.path ? (
                        <ImageWithFallback
                          src={`${API_BASE_URL}${itemPhoto.path}`}
                          alt={item.name}
                          className="h-full w-full object-cover transition duration-200 hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-[#E4F7F3] text-[#00A990]">
                          <Package size={24} />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="break-words font-bold text-[#142D46]">
                        {item.name}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      !isAvailable
                        ? "bg-[#E1E7EB] text-[#667785]"
                        : isSelected
                          ? "bg-[#00BFA5] text-white"
                          : "bg-[#F0F4F6] text-[#60717F]"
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

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <h3 className="font-semibold text-gray-900">Collection Summary</h3>

          {summaryLoading ? (
            <p className="mt-2 text-sm text-gray-500">Updating summary...</p>
          ) : summaryError ? (
            <p className="mt-2 text-sm text-red-600">{summaryError}</p>
          ) : collectionSummary ? (
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Selected boxes</span>
                <span className="font-medium">
                  {collectionSummary.itemCount}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">Price per box</span>
                <span className="font-medium">
                  ₹{collectionSummary.pricePerBox}
                </span>
              </div>

              <div className="flex justify-between border-t border-gray-200 pt-2">
                <span className="font-semibold text-gray-900">
                  Payable amount
                </span>
                <span className="font-semibold text-gray-900">
                  ₹{collectionSummary.amount}
                </span>
              </div>
            </div>
          ) : null}
        </div>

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
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#142D46] px-5 py-4 font-bold text-white shadow-xl transition hover:bg-[#1C405E] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {collecting ? (
                <>
                  <LoaderCircle className="animate-spin" size={19} />
                  Processing...
                </>
              ) : (
                `Confirm Collection (${selectedIds.length})`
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
              className="relative flex max-h-[90vh] w-full max-w-3xl items-center justify-center"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="Close image preview"
                className="absolute -right-2 -top-12 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#142D46] shadow-lg transition hover:bg-gray-200 sm:right-0"
              >
                <X size={22} />
              </button>

              <ImageWithFallback
                src={previewImage.src}
                alt={previewImage.alt}
                className="max-h-[85vh] w-full rounded-xl object-contain"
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

        <p className="mt-8 pb-5 text-center text-xs text-[#9AA6B2]">
          NexonPod · Secure Item Collection
        </p>
      </div>
    </main>
  );
}
