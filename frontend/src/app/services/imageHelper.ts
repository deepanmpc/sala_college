// Smart image selection based on college name/type
export const getCollegeImageUrl = (collegeName: string): string => {
  const nameLower = collegeName.toLowerCase();

  // Architecture colleges
  if (nameLower.includes('architecture') || nameLower.includes('design') || nameLower.includes('iit')) {
    return '/src/images/Architecture.png';
  }

  // Arts & Science colleges
  if (nameLower.includes('arts') && nameLower.includes('science') || nameLower.includes('liberal arts')) {
    return '/src/images/arts&science.png';
  }

  // Degree programs
  if (nameLower.includes('degree') || nameLower.includes('institute')) {
    return '/src/images/Degree.png';
  }

  // Engineering/Technology colleges
  if (
    nameLower.includes('engineering') ||
    nameLower.includes('technology') ||
    nameLower.includes('nit') ||
    nameLower.includes('iit')
  ) {
    return '/src/images/Engineering.png';
  }

  // Medical colleges
  if (nameLower.includes('medical') || nameLower.includes('dental') || nameLower.includes('aiims')) {
    return '/src/images/Medical.png';
  }

  // Universities
  if (nameLower.includes('university') || nameLower.includes('college of')) {
    return '/src/images/University.png';
  }

  // Default to university
  return '/src/images/University.png';
};
