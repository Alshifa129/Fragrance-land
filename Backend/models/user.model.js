import mongoose from "mongoose";
import bcrypt from "bcrypt";
import validator from "validator";

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    password: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      required: [true, "Role is required"],
      enum: {
        values: ["admin", "customer"],
        message: "Role must be either admin or customer",
      },
      default: "customer",
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    lastLogin: {
      type: Date,
    },
  },
  { timestamps: true }
);

userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ phone: 1 }, { unique: true, sparse: true });

userSchema.path("email").validate(function (value) {
  if (!value) return true;
  return validator.isEmail(value);
}, "Please provide a valid email address");

userSchema.path("phone").validate(function (value) {
  if (!value) return true;
  return validator.isMobilePhone(value, "any", { strictMode: true });
}, "Please provide a valid phone number in E.164 format (e.g., +14155552671)");

userSchema.pre("validate", function (next) {
  if (this.role === "admin") {
    if (!this.email) {
      this.invalidate("email", "Admin must have an email address");
    }
    if (!this.password) {
      this.invalidate("password", "Admin must have a password");
    }
  }
  if (this.role === "customer") {
    if (!this.email && !this.phone) {
      this.invalidate(
        "email",
        "Customer must provide either email or phone number"
      );
    }
  }
  next();
});

userSchema.pre("save", async function (next) {
  if (!this.isModified("password") || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
