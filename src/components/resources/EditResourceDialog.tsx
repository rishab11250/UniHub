"use client";

import * as React from "react";
import { Edit3, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RESOURCE_CATEGORIES, RESOURCE_STATUSES } from "@/lib/constants";
import { formatApiError } from "@/lib/format";
import { IResource } from "@/types";

interface EditResourceDialogProps {
  resource: IResource;
  onSuccess: (updated: IResource) => void;
}

export function EditResourceDialog({
  resource,
  onSuccess,
}: EditResourceDialogProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [formData, setFormData] = React.useState({
    name: resource.name,
    description: resource.description,
    category: resource.category,
    building: resource.location.building,
    floor: resource.location.floor,
    room: resource.location.room,
    totalQuantity: resource.totalQuantity,
    imageUrl: resource.images?.[0] ?? "",
    instructions: resource.instructions ?? "",
    status: resource.status,
  });

  // Sync form data if resource prop changes
  React.useEffect(() => {
    setFormData({
      name: resource.name,
      description: resource.description,
      category: resource.category,
      building: resource.location.building,
      floor: resource.location.floor,
      room: resource.location.room,
      totalQuantity: resource.totalQuantity,
      imageUrl: resource.images?.[0] ?? "",
      instructions: resource.instructions ?? "",
      status: resource.status,
    });
  }, [resource]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !formData.name.trim() ||
      !formData.description.trim() ||
      !formData.building.trim() ||
      !formData.floor.trim() ||
      !formData.room.trim()
    ) {
      setError("Please fill in all required resource and location fields.");
      return;
    }

    setIsSubmitting(true);

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      category: formData.category,
      location: {
        building: formData.building.trim(),
        floor: formData.floor.trim(),
        room: formData.room.trim(),
      },
      totalQuantity: Number(formData.totalQuantity),
      images: formData.imageUrl.trim() ? [formData.imageUrl.trim()] : [],
      instructions: formData.instructions.trim(),
      status: formData.status,
    };

    try {
      const res = await fetch(`/api/resources/${resource._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(formatApiError(data, "Failed to update resource"));
      }

      onSuccess(data.data);
      setIsOpen(false);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
        onClick={() => setIsOpen(true)}
        title="Edit resource"
      >
        <Edit3 className="h-3.5 w-3.5" />
        <span className="sr-only">Edit</span>
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-xl border border-border bg-card p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="text-lg font-bold text-foreground">
                Edit Resource: {resource.name}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setIsOpen(false)}
              >
                ✕
              </Button>
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-foreground">
                  Resource Name *
                </label>
                <Input
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-input bg-background p-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-input bg-background p-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {RESOURCE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Total Quantity *
                  </label>
                  <Input
                    required
                    type="number"
                    min={1}
                    value={formData.totalQuantity}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        totalQuantity: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Location Fields */}
              <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-3">
                <span className="text-xs font-semibold text-foreground">
                  Physical Campus Location *
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] text-muted-foreground">
                      Building
                    </label>
                    <Input
                      required
                      value={formData.building}
                      onChange={(e) =>
                        setFormData({ ...formData, building: e.target.value })
                      }
                      className="mt-0.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-muted-foreground">
                      Floor
                    </label>
                    <Input
                      required
                      value={formData.floor}
                      onChange={(e) =>
                        setFormData({ ...formData, floor: e.target.value })
                      }
                      className="mt-0.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-muted-foreground">
                      Room / Lab
                    </label>
                    <Input
                      required
                      value={formData.room}
                      onChange={(e) =>
                        setFormData({ ...formData, room: e.target.value })
                      }
                      className="mt-0.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as IResource["status"],
                      })
                    }
                    className="mt-1 w-full rounded-md border border-input bg-background p-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {RESOURCE_STATUSES.map((s) => (
                      <option key={s} value={s} className="capitalize">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Image URL (Optional)
                  </label>
                  <Input
                    type="url"
                    value={formData.imageUrl}
                    onChange={(e) =>
                      setFormData({ ...formData, imageUrl: e.target.value })
                    }
                    className="mt-1 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground">
                  Usage Instructions &amp; Safety Guidelines (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formData.instructions}
                  onChange={(e) =>
                    setFormData({ ...formData, instructions: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-input bg-background p-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-2 border-t border-border/60 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="gap-2"
                >
                  {isSubmitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Save Changes</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
