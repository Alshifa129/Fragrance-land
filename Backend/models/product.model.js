import mongoose from "mongoose";
import slugify from "slugify";
import validator from "validator";

const { Schema } = mongoose;

const VOLUME_ENUM = ["30ml", "50ml", "75ml", "90ml", "100ml", "125ml", "150ml", "200ml"];

const FRAGRANCE_TYPE_ENUM = [
  "Extrait de Parfum",
  "Parfum",
  "Eau de Parfum",
  "Eau de Toilette",
  "Eau de Cologne",
  "Body Mist",
];

const GENDER_ENUM = ["Men", "Women", "Unisex"];

const variantSchema = new Schema(
  {
    sku: {
      type: String,
      required: [true, "SKU is required"],
      trim: true,
    },
    volume: {
      type: String,
      required: [true, "Volume is required"],
      enum: {
        values: VOLUME_ENUM,
        message: "Volume must be one of: {VALUES}",
      },
    },
    basePrice: {
      type: Number,
      required: [true, "Base price is required"],
      min: [0, "Base price cannot be negative"],
    },
    salePrice: {
      type: Number,
      min: [0, "Sale price cannot be negative"],
    },
    stock: {
      type: Number,
      required: [true, "Stock is required"],
      min: [0, "Stock cannot be negative"],
    },
    barcode: {
      type: String,
      trim: true,
    },
  },
  { _id: true }
);

const productSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [2, "Product name must be at least 2 characters"],
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [3000, "Description cannot exceed 3000 characters"],
    },
    brand: {
      type: Schema.Types.ObjectId,
      ref: "Brand",
      required: [true, "Brand is required"],
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
    },
    variants: {
      type: [variantSchema],
      validate: {
        validator: function (variants) {
          return variants.length > 0;
        },
        message: "At least one variant is required",
      },
    },
    images: {
      type: [String],
      validate: {
        validator: function (urls) {
          return urls.every((url) => validator.isURL(url));
        },
        message: "Each image must be a valid URL",
      },
    },
    fragranceType: {
      type: String,
      enum: {
        values: FRAGRANCE_TYPE_ENUM,
        message: "Fragrance type must be one of: {VALUES}",
      },
    },
    gender: {
      type: String,
      enum: {
        values: GENDER_ENUM,
        message: "Gender must be one of: {VALUES}",
      },
    },
    tags: {
      type: [String],
      trim: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: [0, "Rating cannot be less than 0"],
      max: [5, "Rating cannot exceed 5"],
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isListed: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ brand: 1 });
productSchema.index({ category: 1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ tags: 1 });
productSchema.index({ "variants.sku": 1 }, { unique: true });

productSchema.pre("validate", function (next) {
  if (this.isModified("name") && !this.slug) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  next();
});

productSchema.pre("validate", function (next) {
  if (this.variants && this.variants.length > 0) {
    for (const variant of this.variants) {
      if (
        variant.salePrice != null &&
        variant.basePrice != null &&
        variant.salePrice > variant.basePrice
      ) {
        variant.invalidate(
          "salePrice",
          "Sale price must not exceed base price",
          variant.salePrice
        );
      }
    }
  }
  next();
});

const Product = mongoose.model("Product", productSchema);

export default Product;
