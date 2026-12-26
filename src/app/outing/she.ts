import lady from '../../assets/quest/lady.webp';

/** The one who rules the field: she is nobody's beast, so she is not in the list of fighters. */
export const she = {
  name: 'Полудниця',
  color: '#ffc24a',
  face: () => `<i class="face she" aria-hidden="true" style="background-image:url('${lady}')"></i>`,
};
