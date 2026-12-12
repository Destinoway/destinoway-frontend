export const SECTION_TITLE_TYPE =
  "text-xl leading-tight font-bold tracking-tight min-[375px]:text-2xl min-[425px]:text-[30px] min-[1440px]:text-5xl min-[2560px]:text-6xl md:text-3xl lg:text-4xl";
export const SECTION_DESCRIPTION_TYPE =
  "text-xs min-[375px]:text-sm min-[425px]:text-[15px] min-[1440px]:text-xl min-[2560px]:text-2xl md:text-base lg:text-lg";

export default function SectionHeading({ title, description, center = true }) {
  return (
    <div
      className={`z-10 mt-11! mb-4 w-full px-4 md:mb-4 lg:mb-6 xl:mb-6 2xl:mb-8 ${center ? "mx-auto text-center" : "text-left"} max-w-md sm:max-w-xl md:max-w-2xl lg:max-w-3xl xl:max-w-4xl 2xl:max-w-5xl`}
    >
      <h2 className={`${SECTION_TITLE_TYPE} text-gray-900`}>
        {title}
      </h2>

      {description && (
        <p
          className={`${SECTION_DESCRIPTION_TYPE} mt-2 max-w-xs px-4 text-gray-500 sm:mt-3 sm:max-w-sm md:mt-4 md:max-w-md lg:max-w-xl xl:max-w-2xl 2xl:max-w-3xl ${center ? "mx-auto" : ""}`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
