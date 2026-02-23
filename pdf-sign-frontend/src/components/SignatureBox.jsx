// import { useDraggable } from "@dnd-kit/core";
// export default function SignatureBox() {
//   const { attributes, listeners, setNodeRef, transform } = useDraggable({
//     id: "signature",
//   });
//   const style = {
//     transform: transform
//       ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
//       : undefined,
//   };
//   return (
//     <div
//       ref={setNodeRef}
//       style={style}
//       {...listeners}
//       {...attributes}
//       className="w-40 h-16 bg-blue-400 text-white flex items-center justify-center cursor-move"
//     >
//       Drag Signature
//     </div>
//   );
// }