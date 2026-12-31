import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";

const MAP_STYLES = {
  light:
    "https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard/style.json",
  dark: "https://api.olamaps.io/tiles/vector/v1/styles/default-dark-standard/style.json",
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

const theme = searchParams.get("theme");
const apiKey = searchParams.get("api_key");

    if ((theme !== "light" && theme !== "dark") || !apiKey) {
      return NextResponse.json(
        { message: "Invalid map style request." },
        { status: 400 },
      );
    }

    const styleUrl = new URL(MAP_STYLES[theme]);
    styleUrl.searchParams.set("api_key", apiKey);

    const response = await fetch(styleUrl.toString(), {
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        { message: "Unable to fetch Ola Maps style." },
        { status: response.status },
      );
    }

    const style = await response.json();

    style.layers = style.layers.filter(
      (layer: { id?: string; "source-layer"?: string }) =>
        layer.id !== "3d_model_data" && layer["source-layer"] !== "3d_model",
    );

    return NextResponse.json(style, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
    } catch (error) {
    unstable_rethrow(error);

    console.error("Ola Maps style proxy failed:", error);

    return NextResponse.json(
      { message: "Unable to prepare map style." },
      { status: 500 },
    );
  }
}
