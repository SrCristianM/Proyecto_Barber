import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, IdCard } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import FormFieldError from "../../admin/shared/components/FormFieldError";

export default function FormSelect({
  id,
  name,
  label,
  value,
  onChange,
  options = [],
  error,
  required = false,
  helperBadge,
  icon = <IdCard className="w-4 h-4" />
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setIsOpen(false);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setIsOpen((prev) => !prev);
    }
  };

  const handleSelect = (optionValue) => {
    onChange?.({
      target: {
        name: name ?? id,
        value: optionValue
      }
    });
    setIsOpen(false);
  };

  const normalizedOptions = options.map((opt) => {
    if (typeof opt === "object" && opt !== null) {
      return {
        value: opt.value,
        label: opt.label !== undefined ? opt.label : String(opt.value)
      };
    }
    return { value: opt, label: String(opt) };
  });

  const selectedOption =
    normalizedOptions.find((opt) => String(opt.value) === String(value)) ||
    normalizedOptions[0];

  return (
    <div className="space-y-1.5 relative group" ref={containerRef}>
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label
          htmlFor={id}
          className={`block font-editorial-mono text-[0.66rem] font-medium uppercase tracking-[0.18em] transition-colors duration-200 ${
            error
              ? "text-[#F87171]"
              : isOpen
              ? "text-[#DFBC6A]"
              : "text-[#A19B90] group-focus-within:text-[#DFBC6A]"
          }`}
        >
          {label} {required && <span className="text-[#C9A24A]">*</span>}
        </label>
        {helperBadge && (
          <span className="font-editorial-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] px-1.5 py-0.5 rounded-md bg-[#C9A24A]/10 text-[#DFBC6A] border border-[#C9A24A]/25 select-none transition-colors">
            {helperBadge}
          </span>
        )}
      </div>

      <div
        role="button"
        id={id}
        tabIndex={0}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`auth-field-shell relative w-full h-[48px] min-h-[48px] bg-[#0B0B0E] border rounded-xl text-[#F5F2EB] text-xs sm:text-sm transition-[border-color,background-color,box-shadow] duration-200 cursor-pointer select-none flex items-center justify-between overflow-hidden focus:outline-none ${
          icon ? "pl-10 pr-3.5" : "px-4 pr-3.5"
        } ${
          error
            ? "border-[#F87171]/75 focus:border-[#F87171]"
            : isOpen
            ? "border-[#C9A24A]/65 bg-[#0D0D11] shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
            : "border-[#F5F2EB]/12 hover:border-[#F5F2EB]/22 focus:border-[#C9A24A]/60"
        }`}
      >
        {icon && (
          <div
            className={`absolute left-3.5 pointer-events-none transition-colors duration-200 ${
              isOpen ? "text-[#C9A24A]" : "text-[#6E6960]"
            }`}
          >
            {icon}
          </div>
        )}

        <span className="truncate font-normal text-[#F5F2EB]">
          {selectedOption ? selectedOption.label : "Selecciona..."}
        </span>

        <ChevronDown
          className={`w-4 h-4 shrink-0 ml-2 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#C9A24A]" : "text-[#6E6960]"
          }`}
        />
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, transform: "translateY(-6px) scale(0.98)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={{ opacity: 0, transform: "translateY(-6px) scale(0.98)" }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            className="absolute left-0 right-0 mt-1.5 z-50 bg-[#121216] border border-[#C9A24A]/35 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] overflow-hidden py-1.5 max-h-60 overflow-y-auto"
          >
            {normalizedOptions.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.value)}
                  className={`px-3.5 py-2.5 text-xs sm:text-sm flex items-center justify-between cursor-pointer transition-colors duration-150 ${
                    isSelected
                      ? "bg-[#C9A24A]/15 text-[#DFBC6A] font-semibold"
                      : "text-[#D6D1C7] hover:bg-[#F5F2EB]/[0.05] hover:text-[#F5F2EB]"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-4 h-4 text-[#C9A24A] shrink-0" />}
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>

      <FormFieldError error={error} />
    </div>
  );
}
