"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  LoaderCircle,
  Store,
  AlertCircle,
  Check,
  X,
  Image as ImageIcon,
  Clock3,
  Phone,
  MapPin,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";

import {
  getStoreProfileReview,
  approveStoreProfileReview,
  rejectStoreProfileReview,
  type StoreProfileReviewRequest,
} from "@/services/superadmin/storeProfileReviewService";
import LoadingState from "@/components/common/LoadingState";
import ImageWithFallback from "@/components/common/ImageWithFallback";
import API_BASE_URL from "@/services/common/api";
import { getPendingStoreProfileImage } from "@/services/superadmin/storeProfileReviewService";

export default function StoreProfileReviewPage() {
  const params = useParams<{ requestId: string }>();
  const router = useRouter();

  const [request, setRequest] = useState<StoreProfileReviewRequest | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<
    "approve" | "reject" | null
  >(null);

  const [actionError, setActionError] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [requestedMainImage, setRequestedMainImage] = useState("");
  const [requestedGalleryImages, setRequestedGalleryImages] = useState<
    string[]
  >([]);

  useEffect(() => {
    let isMounted = true;

    const loadRequest = async () => {
      try {
        setLoading(true);
        setError("");

        const result = await getStoreProfileReview(params.requestId);

        if (isMounted) {
          setRequest(result);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load the review request.",
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (params.requestId) {
      loadRequest();
    }

    return () => {
      isMounted = false;
    };
  }, [params.requestId]);

  const handleApprove = async () => {
    try {
      setActionLoading("approve");
      setActionError("");

      await approveStoreProfileReview(params.requestId);

      router.push("/superadmin/dashboard/store-requests");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to approve this request.",
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      setActionError("Please enter a reason for rejecting this request.");
      return;
    }

    try {
      setActionLoading("reject");
      setActionError("");

      await rejectStoreProfileReview(params.requestId, rejectReason.trim());

      router.push("/superadmin/dashboard/store-requests");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to reject this request.",
      );
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    if (!request || request.status !== "pending") return;

    let isMounted = true;
    const objectUrls: string[] = [];

    console.log("Current store image:", request.storeId?.image);
    console.log("Proposed store image:", request.proposedProfile.image);

    const loadRequestedImages = async () => {
      try {
        if (
          request.proposedProfile.image?.path &&
          request.proposedProfile.image.path !== request.storeId?.image?.path
        ) {
          const blob = await getPendingStoreProfileImage(
            params.requestId,
            "main",
          );

          if (!isMounted) return;

          const url = URL.createObjectURL(blob);
          objectUrls.push(url);
          setRequestedMainImage(url);
        }

        console.log("Current gallery images:", request.storeId?.images);
        console.log("Proposed gallery images:", request.proposedProfile.images);
        const currentGallery = request.storeId?.images || [];
        const proposedGallery = request.proposedProfile.images || [];

        const currentGalleryPaths = new Set(
          currentGallery.map((image) => image.path),
        );

        const galleryUrls: string[] = [];

        for (let index = 0; index < proposedGallery.length; index++) {
          const proposedImage = proposedGallery[index];

          // Skip images that already exist in the current store profile.
          if (currentGalleryPaths.has(proposedImage.path)) {
            continue;
          }

          try {
            const blob = await getPendingStoreProfileImage(
              params.requestId,
              "gallery",
              index,
            );

            if (!isMounted) return;

            const url = URL.createObjectURL(blob);
            objectUrls.push(url);
            galleryUrls.push(url);
          } catch (imageError) {
            console.error(
              `Unable to load new gallery image ${index + 1}:`,
              imageError,
            );
          }
        }

        if (isMounted) {
          setRequestedGalleryImages(galleryUrls);
        }
      } catch (imageError) {
        console.error("Unable to load requested store images:", imageError);
      }
    };

    loadRequestedImages();

    return () => {
      isMounted = false;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [request, params.requestId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-(--background) px-6 py-10">
        <div className="flex min-h-[60vh] items-center justify-center">
          <LoadingState size={120} />
        </div>
      </main>
    );
  }

  if (error || !request) {
    return (
      <main className="min-h-screen bg-(--background) px-6 py-10">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-2xl border border-red-100 bg-(--surface) p-6 text-sm text-red-600">
            <AlertCircle className="mb-2" size={22} />
            {error || "Review request not found."}
          </div>
        </div>
      </main>
    );
  }

  const currentStore = request.storeId;
  const proposed = request.proposedProfile;

  return (
    <main className="min-h-screen bg-(--background) px-4 py-8 sm:px-6 lg:px-8">
      {actionLoading && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#F5F8FA]/70 backdrop-blur-sm">
          <LoadingState size={140} />
        </div>
      )}
      <div className="mx-auto max-w-7xl">
        <button
          type="button"
          onClick={() => router.push("/superadmin/dashboard/stores")}
          className="mb-6 flex items-center gap-2 text-sm font-semibold text-(--text-secondary) transition hover:text-(--primary)"
        >
          <ArrowLeft size={17} />
          Back to Stores
        </button>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-(--primary)">
              <Store size={20} />
              <span className="text-sm font-semibold">
                Store Profile Verification
              </span>
            </div>

            <h1 className="text-2xl font-bold text-(--text-primary) sm:text-3xl">
              Review Store Changes
            </h1>

            <p className="mt-2 text-sm text-(--text-secondary)">
              Compare the current store profile with the requested changes.
            </p>
          </div>

          <span className="w-fit rounded-full bg-amber-50 px-4 py-2 text-xs font-semibold capitalize text-amber-700">
            {request.status}
          </span>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-(--text-primary)">
                Store Information
              </h2>
              <p className="mt-1 text-xs text-(--text-secondary)">
                Compare existing details with the requested information.
              </p>
            </div>

            {currentStore ? (
              <div className="space-y-3">
                <ComparisonDetail
                  label="Store Status"
                  currentValue={currentStore.isActive ? "Active" : "Inactive"}
                  proposedValue={
                    proposed.isActive === true
                      ? "Active"
                      : proposed.isActive === false
                        ? "Inactive"
                        : "Not provided"
                  }
                />

                <ComparisonDetail
                  label="Store Name"
                  currentValue={currentStore.name}
                  proposedValue={proposed.name}
                />

                <ComparisonDetail
                  label="Contact Number"
                  currentValue={currentStore.contactNumber}
                  proposedValue={proposed.contactNumber}
                />

                <ComparisonDetail
                  label="Physical Store Address"
                  currentValue={currentStore.address}
                  proposedValue={proposed.address}
                />

                <ComparisonDetail
                  label="Address Link"
                  currentValue={currentStore.addressLink}
                  proposedValue={proposed.addressLink}
                />

                <ComparisonDetail
                  label="Store Timings"
                  currentValue={currentStore.timings}
                  proposedValue={proposed.timings}
                />

                <ComparisonDetail
                  label="Services"
                  currentValue={currentStore.services?.join(", ")}
                  proposedValue={proposed.services?.join(", ")}
                />
              </div>
            ) : (
              <p className="text-sm text-red-500">
                Current store information is unavailable.
              </p>
            )}
          </section>
        </div>

        {currentStore && (
          <section className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-(--text-primary)">
                Weekly Store Timings
              </h2>
              <p className="mt-1 text-xs text-(--text-secondary)">
                Compare the current schedule with the requested schedule.
              </p>
            </div>

            <div className="space-y-3">
              {(
                [
                  "monday",
                  "tuesday",
                  "wednesday",
                  "thursday",
                  "friday",
                  "saturday",
                  "sunday",
                ] as const
              ).map((day) => {
                const currentDay = currentStore.weeklyTimings?.[day];
                const proposedDay = proposed.weeklyTimings?.[day];

                const formatTiming = (
                  schedule:
                    | {
                        isClosed?: boolean;
                        openTime?: string;
                        closeTime?: string;
                      }
                    | undefined,
                ) => {
                  if (!schedule) return "Not provided";
                  if (schedule.isClosed) return "Closed";

                  return `${schedule.openTime || "—"} – ${schedule.closeTime || "—"}`;
                };

                return (
                  <ComparisonDetail
                    key={day}
                    label={day.charAt(0).toUpperCase() + day.slice(1)}
                    currentValue={formatTiming(currentDay)}
                    proposedValue={formatTiming(proposedDay)}
                  />
                );
              })}
            </div>
          </section>
        )}

        {currentStore && (
          <section className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm">
            <h2 className="mb-2 text-lg font-bold text-(--text-primary)">
              Main Store Image
            </h2>
            <p className="mb-5 text-xs text-(--text-secondary)">
              Compare the current store image with the requested image.
            </p>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold text-(--text-secondary)">
                  CURRENT IMAGE
                </p>

                {currentStore.image?.path ? (
                  <ImageWithFallback
                    src={`${API_BASE_URL}${currentStore.image.path}`}
                    alt="Current store"
                    className="h-56 w-full rounded-xl border border-(--border) object-cover"
                  />
                ) : (
                  <div className="flex h-56 items-center justify-center rounded-xl bg-(--background) text-sm text-(--text-secondary)">
                    No current image
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[#087d7b]">
                  REQUESTED IMAGE
                </p>

                {proposed.image?.path ? (
                  <ImageWithFallback
                    src={
                      requestedMainImage ||
                      `${API_BASE_URL}${proposed.image.path}`
                    }
                    alt="Requested store"
                    className="h-56 w-full rounded-xl border border-[#b9e5df] object-cover"
                  />
                ) : (
                  <div className="flex h-56 items-center justify-center rounded-xl bg-(--background) text-sm text-(--text-secondary)">
                    No image provided
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {currentStore && (
          <section className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm">
            <h2 className="mb-2 text-lg font-bold text-(--text-primary)">
              Gallery Images
            </h2>
            <p className="mb-5 text-xs text-(--text-secondary)">
              Compare the existing gallery with the requested gallery.
            </p>

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <p className="mb-3 text-xs font-semibold text-(--text-secondary)">
                  CURRENT GALLERY
                </p>

                {currentStore.images?.length ? (
                  <div className="grid grid-cols-2 gap-3">
                    {currentStore.images.map((image, index) => (
                      <ImageWithFallback
                        key={`${image.path}-${index}`}
                        src={`${API_BASE_URL}${image.path}`}
                        alt={`Current gallery ${index + 1}`}
                        className="h-36 w-full rounded-xl border border-(--border) object-cover"
                      />
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-(--background) p-6 text-center text-sm text-(--text-secondary)">
                    No current gallery images
                  </p>
                )}
              </div>

              <div>
                <p className="mb-3 text-xs font-semibold text-[#087d7b]">
                  REQUESTED GALLERY
                </p>

                {proposed.images?.length ? (
                  <div className="grid grid-cols-2 gap-3">
                    {(() => {
                      const currentPaths = new Set(
                        (currentStore.images || []).map((image) => image.path),
                      );

                      let newImageIndex = 0;

                      return proposed.images.map((image, index) => {
                        const alreadyExists = currentPaths.has(image.path);

                        const src = alreadyExists
                          ? `${API_BASE_URL}${image.path}`
                          : requestedGalleryImages[newImageIndex++];

                        return (
                          <div key={`${image.path}-${index}`}>
                            {src ? (
                              <ImageWithFallback
                                src={src}
                                alt={`Requested gallery ${index + 1}`}
                                className="h-36 w-full rounded-xl border border-[#b9e5df] object-cover"
                              />
                            ) : (
                              <div className="flex h-36 items-center justify-center rounded-xl bg-(--background) text-xs text-(--text-secondary)">
                                Image unavailable
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                ) : (
                  <p className="rounded-xl bg-(--background) p-6 text-center text-sm text-(--text-secondary)">
                    No requested gallery images
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Final Review Status */}
        {request.status !== "pending" && (
          <section
            className={`rounded-2xl border p-6 shadow-sm ${
              request.status === "approved"
                ? "border-emerald-200 bg-emerald-50/60"
                : "border-red-200 bg-red-50/60"
            }`}
          >
            <div className="flex items-start gap-3">
              {request.status === "approved" ? (
                <ShieldCheck size={24} className="mt-0.5 text-emerald-600" />
              ) : (
                <AlertCircle size={24} className="mt-0.5 text-red-600" />
              )}

              <div className="min-w-0">
                <h2
                  className={`text-lg font-bold ${
                    request.status === "approved"
                      ? "text-emerald-800"
                      : "text-red-800"
                  }`}
                >
                  Request {request.status}
                </h2>

                <p className="mt-1 text-sm text-(--text-secondary)">
                  {request.status === "approved"
                    ? "The requested store profile changes have been approved and applied."
                    : "The requested store profile changes were rejected. The existing approved profile remains unchanged."}
                </p>

                {request.reviewedAt && (
                  <p className="mt-3 flex items-center gap-2 text-xs text-(--text-secondary)">
                    <CalendarDays size={15} />
                    Reviewed on:{" "}
                    {new Date(request.reviewedAt).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}

                {request.status === "rejected" && request.rejectionReason && (
                  <div className="mt-4 rounded-xl border border-red-100 bg-(--surface)/80 p-4">
                    <p className="mb-1 text-xs font-semibold text-red-700">
                      Rejection Reason
                    </p>
                    <p className="whitespace-pre-wrap text-sm text-(--text-secondary)">
                      {request.rejectionReason}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Review Actions */}
        {request.status === "pending" && (
          <section className="rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-sm">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-(--text-primary)">
                Review Decision
              </h2>
              <p className="mt-1 text-sm text-(--text-secondary)">
                Verify the requested changes before making your decision.
              </p>
            </div>

            {actionError && (
              <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                <AlertCircle size={18} />
                {actionError}
              </div>
            )}

            {showRejectForm && (
              <div className="mb-5 rounded-xl border border-red-100 bg-red-50/50 p-4">
                <label className="mb-2 block text-sm font-semibold text-(--text-primary)">
                  Reason for rejection
                </label>

                <textarea
                  value={rejectReason}
                  onChange={(event) => setRejectReason(event.target.value)}
                  maxLength={500}
                  rows={4}
                  placeholder="Explain why this request is being rejected..."
                  className="w-full resize-none rounded-xl border border-(--border) bg-(--surface) p-3 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
                />

                <p className="mt-1 text-right text-xs text-(--text-secondary)">
                  {rejectReason.length}/500 characters
                </p>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={actionLoading !== null}
                onClick={() => {
                  setActionError("");
                  setShowRejectForm((current) => !current);
                  setRejectReason("");
                }}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-red-200 px-6 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                <X size={17} />
                {showRejectForm ? "Cancel Rejection" : "Reject Request"}
              </button>

              {showRejectForm ? (
                <button
                  type="button"
                  disabled={actionLoading !== null || !rejectReason.trim()}
                  onClick={handleReject}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-red-600 px-6 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionLoading === "reject" ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <X size={17} />
                  )}
                  Confirm Rejection
                </button>
              ) : (
                <button
                  type="button"
                  disabled={actionLoading !== null}
                  onClick={handleApprove}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-(--primary) px-6 text-sm font-semibold text-white transition hover:bg-(--primary-hover) disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionLoading === "approve" ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <Check size={17} />
                  )}
                  Accept Request
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="border-b border-(--border) pb-3 last:border-0">
      <p className="mb-1 text-xs font-medium text-(--text-secondary)">{label}</p>
      <p className="break-words font-semibold text-(--text-primary)">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function ComparisonDetail({
  label,
  currentValue,
  proposedValue,
}: {
  label: string;
  currentValue?: string | null;
  proposedValue?: string | null;
}) {
  const current = currentValue?.trim() || "Not provided";
  const proposed = proposedValue?.trim() || "Not provided";
  const changed = current !== proposed;

  return (
    <div
      className={`rounded-xl border p-3 ${
        changed ? "border-[#b9e5df] bg-[#f0faf8]" : "border-(--border) bg-(--surface)"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-(--text-secondary)">{label}</p>

        {changed && (
          <span className="rounded-full bg-[#d9f3ed] px-2 py-1 text-[10px] font-semibold text-[#087d7b]">
            Changed
          </span>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-(--text-secondary)">
            Current
          </p>
          <p className="break-words text-sm font-semibold text-(--text-primary)">
            {current}
          </p>
        </div>

        <div>
          <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-(--text-secondary)">
            Requested
          </p>
          <p
            className={`break-words text-sm font-semibold ${
              changed ? "text-[#087d7b]" : "text-(--text-primary)"
            }`}
          >
            {proposed}
          </p>
        </div>
      </div>
    </div>
  );
}
